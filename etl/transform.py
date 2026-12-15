"""Chunked pandas extraction, filtering, CMS <11 handling, DAC enrichment, and geocoding."""

from __future__ import annotations

import io
import json
import re
import subprocess
import time
import zipfile
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from typing import Any

import pandas as pd

from etl.config import (
    ACDF_CPT_CODE,
    ALLOWED_PROVIDER_TYPES,
    CERVICAL_CDR_CPT_CODE,
    CMS_MIN_UNSUPPRESSED_BENES,
    CPT_TO_GROUP,
    DAC_NDF_CHUNKSIZE,
    DAC_NDF_USECOLS,
    DOWNLOAD_RETRY_COUNT,
    DOWNLOAD_RETRY_MAX_SECONDS,
    EXCLUDED_ADDON_CPTS,
    PRIMARY_INDEX_CPTS,
    PROV_SVC_CHUNKSIZE,
    PROV_SVC_STREAM_ATTEMPTS,
    PROV_SVC_USECOLS,
    REQUIRED_ENTITY_TYPE_CODE,
    REQUIRED_PLACE_OF_SERVICE,
)
from etl.discover import CmsYearRelease, _curl_binary

_UPPER_TOKENS = {
    "NE", "NW", "SE", "SW", "N", "S", "E", "W",
    "PO", "LLC", "LLP", "PLLC", "PC", "PA", "MD", "DO", "PHD",
    "II", "III", "IV", "V", "USA", "US", "VA", "UCLA", "UCSF", "NYU", "UNC", "USC", "UT", "MUSC", "OHSU",
}
_SUFFIX_MAP = {
    "JR": "Jr.",
    "SR": "Sr.",
    "II": "II",
    "III": "III",
    "IV": "IV",
    "V": "V",
}
_LOWER_WORDS = {"of", "and", "at", "the", "for", "in", "on", "de", "la", "del", "van", "von"}


def clean_str(val: Any) -> str | None:
    if val is None or pd.isna(val):
        return None
    s = str(val).strip()
    return s if s else None


def smart_title(val: Any) -> str | None:
    """Convert ALL-CAPS CMS/DAC text to readable title case while preserving abbreviations."""
    s = clean_str(val)
    if not s:
        return None
    # If already mixed case, only normalize excessive whitespace
    if any(ch.islower() for ch in s) and any(ch.isupper() for ch in s):
        return re.sub(r"\s+", " ", s)

    tokens = re.split(r"(\s+|-|/)", s)
    out: list[str] = []
    word_idx = 0
    for tok in tokens:
        if not tok or tok.isspace() or tok in ("-", "/"):
            out.append(tok)
            continue
        bare = re.sub(r"[^A-Za-z0-9]", "", tok).upper()
        if bare in _UPPER_TOKENS:
            out.append(tok.upper())
        elif word_idx > 0 and bare.lower() in _LOWER_WORDS:
            out.append(tok.lower())
        elif tok.upper().startswith("MC") and len(tok) > 3 and tok[2].isalpha():
            out.append("Mc" + tok[2].upper() + tok[3:].lower())
        elif "'" in tok:
            parts = tok.split("'")
            out.append("'".join(p[:1].upper() + p[1:].lower() if p else "" for p in parts))
        else:
            out.append(tok[:1].upper() + tok[1:].lower())
        word_idx += 1
    return re.sub(r"\s+", " ", "".join(out)).strip()


def normalize_name_suffix(val: Any) -> str | None:
    s = clean_str(val)
    if not s:
        return None
    bare = re.sub(r"[^A-Za-z0-9]", "", s).upper()
    if bare in _SUFFIX_MAP:
        return _SUFFIX_MAP[bare]
    return smart_title(s)


def split_embedded_suffix(last_name: str, existing_suffix: str | None) -> tuple[str, str | None]:
    """Normalize CMS surnames that embed generational suffixes like 'Edwards, Ii' or 'Smith Jr'."""
    if not last_name:
        return last_name, existing_suffix
    m = re.match(r"^(.*?)[,\s]+(jr\.?|sr\.?|ii|iii|iv|v)$", last_name.strip(), re.IGNORECASE)
    if not m:
        return last_name.strip(), existing_suffix
    cleaned_last = m.group(1).strip(" ,")
    extracted = normalize_name_suffix(m.group(2))
    return cleaned_last, existing_suffix or extracted


def normalize_credentials(val: Any) -> str | None:
    s = clean_str(val)
    if not s:
        return None
    s_clean = re.sub(r"\.", "", s).upper()
    s_clean = re.sub(r"\s+", " ", s_clean).strip(" ,")
    replacements = {
        "MD": "MD",
        "DO": "DO",
        "MD PHD": "MD, PhD",
        "MD, PHD": "MD, PhD",
        "MD FACS": "MD, FACS",
        "MD, FACS": "MD, FACS",
        "MD FAANS": "MD, FAANS",
        "MD, FAANS": "MD, FAANS",
        "DO FACOS": "DO, FACOS",
        "DO, FACOS": "DO, FACOS",
    }
    return replacements.get(s_clean, s_clean)


# Professional degrees that a displayed credential can name. Fellowships, other degrees and
# free text ("PHD", "FACS", "MS", "DR") are not degrees of practice and are ignored here.
_DEGREE_CLASSES = {
    "MD": "MD", "MBBS": "MD", "MBCHB": "MD", "MB": "MD", "BCH": "MD",
    "DO": "DO",
    "PA": "PA", "PAC": "PA",
    "NP": "NP", "APRN": "NP", "ARNP": "NP", "CRNP": "NP", "FNP": "NP",
}


def credential_degrees(val: Any) -> frozenset[str]:
    """Return the professional degrees (MD, DO, PA, NP) a credential string names."""
    s = clean_str(val)
    if not s:
        return frozenset()
    s = s.upper().replace(".", "")
    s = re.sub(r"\bMEDICAL DOCTOR\b", "MD", s)
    s = re.sub(r"\bDOCTOR OF OSTEOPATH(?:Y|IC MEDICINE)\b", "DO", s)
    s = re.sub(r"\bM\s+D\b", "MD", s)
    s = re.sub(r"\bD\s+O\b", "DO", s)
    s = re.sub(r"\bPA-C\b", "PAC", s)
    tokens = re.split(r"[^A-Z]+", s)
    degrees = {_DEGREE_CLASSES[t] for t in tokens if t in _DEGREE_CLASSES}
    # After MD or DO, a bare "PA" (like "PC") names a professional association, not a physician assistant
    if degrees & {"MD", "DO"} and "PA" in tokens and "PAC" not in tokens:
        degrees.discard("PA")
    return frozenset(degrees)


def resolve_credentials(
    medicare_values: list[Any],
    clinician_file_values: list[Any],
) -> tuple[str | None, str | None, str | None, bool]:
    """Keep each source's credentials and decide which one, if any, is displayed.

    Returns (displayed, medicare, clinician_file, conflict). The two sources are kept as
    given (normalized, distinct, in the order received). When they name different
    professional degrees (for example MD in one and DO or PA in the other), neither is
    displayed and the record is flagged for review, because the files don't show which is right.
    """
    med = list(dict.fromkeys(c for c in (normalize_credentials(v) for v in medicare_values) if c))
    dac = list(dict.fromkeys(c for c in (normalize_credentials(v) for v in clinician_file_values) if c))
    degrees: set[str] = set()
    for c in med + dac:
        degrees |= credential_degrees(c)
    conflict = len(degrees) > 1
    displayed = None if conflict else (dac[0] if dac else (med[0] if med else None))
    return (
        displayed,
        "; ".join(med) if med else None,
        "; ".join(dac) if dac else None,
        conflict,
    )


def normalize_zip5(val: Any) -> str | None:
    """Normalize 4-, 5-, 8-, or 9-digit US ZIP codes to a 5-digit zero-padded ZIP5."""
    s = clean_str(val)
    if not s:
        return None
    digits = re.sub(r"\D", "", s)
    if not digits:
        return None
    if len(digits) == 9:
        z = digits[:5]
    elif len(digits) == 8:
        z = ("0" + digits)[:5]
    elif len(digits) == 5:
        z = digits
    elif len(digits) in (3, 4):
        z = digits.zfill(5)
    elif len(digits) > 5:
        z = digits[:5]
    else:
        return None
    if len(z) != 5 or z == "00000":
        return None
    return z


def normalize_phone(val: Any) -> tuple[str | None, str | None]:
    """Return (formatted '(XXX) XXX-XXXX', raw 'XXXXXXXXXX') or (None, None)."""
    s = clean_str(val)
    if not s:
        return None, None
    digits = re.sub(r"\D", "", s)
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    if len(digits) != 10 or digits == "0000000000":
        return None, None
    formatted = f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
    return formatted, digits


def round_ratio(numerator: int | None, denominator: int | None) -> Decimal | None:
    if numerator is None or denominator is None or denominator <= 0:
        return None
    val = Decimal(numerator) / Decimal(denominator)
    return val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def round_pct(numerator: int | None, denominator: int | None) -> Decimal | None:
    if numerator is None or denominator is None or (numerator + denominator) <= 0:
        return None
    val = (Decimal(numerator) * Decimal("100")) / Decimal(numerator + denominator)
    return val.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)


def download_command(url: str, tmp: Path) -> list[str]:
    """The curl command for one file download.

    curl retries a timeout or an HTTP 408, 429, 500, 502, 503 or 504 answer by itself. With no
    fixed --retry-delay it waits 1 second, then doubles the wait each time up to 10 minutes, and
    when the server sends Retry-After it waits that long instead. --retry-max-time stops the
    retries after DOWNLOAD_RETRY_MAX_SECONDS, so a busy CMS server gets about half an hour.
    """
    return [
        _curl_binary(),
        "-fsSL",
        "--retry", str(DOWNLOAD_RETRY_COUNT),
        "--retry-max-time", str(DOWNLOAD_RETRY_MAX_SECONDS),
        "-o", str(tmp),
        url,
    ]


def download_file(url: str, dest: Path) -> Path:
    """Download a remote file atomically using curl, retrying patiently (see download_command)."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    subprocess.run(download_command(url, tmp), check=True)
    tmp.replace(dest)
    return dest


def _source_sidecar(dest: Path) -> Path:
    return dest.with_name(dest.name + ".source.json")


def cached_download(url: str, dest: Path, identity: dict[str, Any]) -> tuple[Path, str]:
    """Reuse a cached download only when its recorded source identity equals `identity`.

    `identity` holds the URL plus whatever version marker the source publishes (the CMS
    catalog's `modified` date, or an HTTP Last-Modified / ETag). A cached file with no
    record, a different URL or a different version marker is downloaded again, and the
    new identity is recorded beside it.
    """
    sidecar = _source_sidecar(dest)
    has_version_marker = any(v for k, v in identity.items() if k != "url")
    if has_version_marker and dest.exists() and sidecar.exists():
        try:
            prior = json.loads(sidecar.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            prior = None
        if prior == identity:
            return dest, "reused"
    if sidecar.exists():
        sidecar.unlink()
    download_file(url, dest)
    sidecar.write_text(json.dumps(identity, indent=2, sort_keys=True), encoding="utf-8")
    return dest, "downloaded"


def load_zip_centroids(
    census_zip_path: Path,
    census_source_label: str,
    geonames_zip_path: Path | None = None,
) -> pd.DataFrame:
    """Build unified U.S. ZIP5 -> (latitude, longitude, city, state_code, source) table.

    Primary authoritative coordinates come from the U.S. Census Bureau ZCTA Gazetteer.
    GeoNames US postal codes enrich city/state metadata and add PO Box / institutional
    ZIP5 codes absent from Census ZCTAs.
    """
    gn_map: dict[str, tuple[float, float, str | None, str | None]] = {}
    if geonames_zip_path and geonames_zip_path.exists():
        with zipfile.ZipFile(geonames_zip_path) as zf:
            txt_name = "US.txt" if "US.txt" in zf.namelist() else [n for n in zf.namelist() if n.endswith(".txt")][0]
            with zf.open(txt_name) as fh:
                for raw_line in io.TextIOWrapper(fh, encoding="utf-8", errors="replace"):
                    parts = raw_line.rstrip("\r\n").split("\t")
                    if len(parts) < 11:
                        continue
                    z5 = normalize_zip5(parts[1])
                    if not z5:
                        continue
                    try:
                        lat = float(parts[9])
                        lng = float(parts[10])
                    except ValueError:
                        continue
                    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
                        continue
                    city = clean_str(parts[2])
                    st = clean_str(parts[4])
                    if st and len(st) > 2:
                        st = st[:2]
                    if z5 not in gn_map:
                        gn_map[z5] = (lat, lng, city, st.upper() if st else None)

    rows: dict[str, dict[str, Any]] = {}
    with zipfile.ZipFile(census_zip_path) as zf:
        txt_name = [n for n in zf.namelist() if n.endswith(".txt")][0]
        with zf.open(txt_name) as fh:
            wrapper = io.TextIOWrapper(fh, encoding="utf-8", errors="replace")
            header_line = wrapper.readline()
            sep = "|" if "|" in header_line else "\t"
            headers = [h.strip() for h in header_line.rstrip("\r\n").split(sep)]
            idx_geo = headers.index("GEOID")
            idx_lat = headers.index("INTPTLAT")
            idx_lng = headers.index("INTPTLONG")

            for raw_line in wrapper:
                parts = raw_line.rstrip("\r\n").split(sep)
                if len(parts) <= max(idx_geo, idx_lat, idx_lng):
                    continue
                z5 = normalize_zip5(parts[idx_geo])
                if not z5:
                    continue
                try:
                    lat = float(parts[idx_lat].strip())
                    lng = float(parts[idx_lng].strip())
                except ValueError:
                    continue
                gn_entry = gn_map.get(z5)
                rows[z5] = {
                    "zip5": z5,
                    "latitude": lat,
                    "longitude": lng,
                    "city": gn_entry[2] if gn_entry else None,
                    "state_code": gn_entry[3] if gn_entry else None,
                    "source": census_source_label,
                }

    # Supplement with GeoNames ZIPs absent from Census ZCTAs (PO Box & unique facility ZIPs)
    for z5, (lat, lng, city, st) in gn_map.items():
        if z5 not in rows:
            rows[z5] = {
                "zip5": z5,
                "latitude": lat,
                "longitude": lng,
                "city": city,
                "state_code": st,
                "source": "geonames_us",
            }

    df = pd.DataFrame(rows.values()).sort_values("zip5").reset_index(drop=True)
    return df


def filter_prov_svc_dataframe_chunk(chunk: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, int]]:
    """Apply strict Technical Specification Section 2 & 3 filters to one pandas chunk."""
    total_rows = len(chunk)

    c1 = chunk[chunk["Rndrng_Prvdr_Ent_Cd"] == REQUIRED_ENTITY_TYPE_CODE]
    ent_i_rows = len(c1)

    c2 = c1[c1["Rndrng_Prvdr_Type"].isin(ALLOWED_PROVIDER_TYPES)]
    specialty_rows = len(c2)

    c3 = c2[c2["Place_Of_Srvc"] == REQUIRED_PLACE_OF_SERVICE]
    pos_f_rows = len(c3)

    hcpcs_clean = c3["HCPCS_Cd"].astype(str).str.strip().str.upper()
    addon_excluded_rows = int(hcpcs_clean.isin(EXCLUDED_ADDON_CPTS).sum())

    c4 = c3[hcpcs_clean.isin(PRIMARY_INDEX_CPTS)].copy()
    suppressed_dropped_rows = 0
    if len(c4) > 0:
        c4["HCPCS_Cd"] = c4["HCPCS_Cd"].astype(str).str.strip().str.upper()
        benes_num = pd.to_numeric(c4["Tot_Benes"], errors="coerce")
        valid_mask = benes_num.notna() & (benes_num >= CMS_MIN_UNSUPPRESSED_BENES)
        suppressed_dropped_rows = int((~valid_mask).sum())
        c4 = c4[valid_mask]

    stats = {
        "total_rows": total_rows,
        "ent_i_rows": ent_i_rows,
        "ortho_neuro_rows": specialty_rows,
        "pos_f_rows": pos_f_rows,
        "addon_excluded_rows": addon_excluded_rows,
        "suppressed_dropped_rows": suppressed_dropped_rows,
        "primary_kept_rows": len(c4),
    }
    return c4, stats


_SOURCE_KEY_COLS = ["Rndrng_NPI", "HCPCS_Cd", "Place_Of_Srvc"]
_FUNNEL_KEYS = (
    "total_rows",
    "ent_i_rows",
    "ortho_neuro_rows",
    "pos_f_rows",
    "addon_excluded_rows",
    "suppressed_dropped_rows",
    "primary_kept_rows",
)


def assert_unique_source_keys(df: pd.DataFrame, year: int) -> None:
    """Refuse an annual extract in which one NPI, HCPCS code and place of service appear twice.

    CMS publishes one row per provider, code and place of service, so a repeated key means
    the stream was read twice or the file is damaged; summing such rows would inflate counts.
    """
    if df.empty:
        return
    keys = pd.DataFrame({c: df[c].astype(str).str.strip().str.upper() for c in _SOURCE_KEY_COLS})
    dup = keys.duplicated(keep=False)
    if dup.any():
        raise ValueError(
            f"CMS {year} extract has {int(dup.sum())} rows that repeat an NPI, HCPCS code and "
            "place of service; refusing to add them together."
        )


def _cached_extract_matches(stats_sidecar: Path, release: CmsYearRelease) -> dict[str, Any] | None:
    """Return the cached extract's stats when they were made from this exact CMS release."""
    if not stats_sidecar.exists() or not release.modified:
        return None
    try:
        prior = json.loads(stats_sidecar.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if prior.get("csv_url") == release.csv_url and prior.get("modified") == release.modified:
        return prior
    return None


def _stream_filtered_rows(csv_url: str, chunksize: int) -> tuple[pd.DataFrame, dict[str, int]]:
    """Stream one annual CSV through curl into pandas exactly once, with fresh counters.

    curl runs without --retry here: a retry after a partial transfer would send the
    first rows into the pipe a second time. A failed stream raises instead, and the
    caller starts the whole year again from the first row.
    """
    totals = {k: 0 for k in _FUNNEL_KEYS}
    kept_chunks: list[pd.DataFrame] = []
    proc = subprocess.Popen(
        [_curl_binary(), "-fsSL", csv_url],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        reader = pd.read_csv(
            proc.stdout,
            usecols=PROV_SVC_USECOLS,
            dtype=str,
            chunksize=chunksize,
            low_memory=False,
        )
        for chunk in reader:
            kept, st = filter_prov_svc_dataframe_chunk(chunk)
            for k, v in st.items():
                totals[k] += v
            if len(kept) > 0:
                kept_chunks.append(kept)
    finally:
        if proc.stdout:
            proc.stdout.close()
        rc = proc.wait()
        err = proc.stderr.read().decode("utf-8", errors="replace") if proc.stderr else ""
        if proc.stderr:
            proc.stderr.close()
    if rc != 0:
        raise RuntimeError(f"curl exited with code {rc}: {err[:400]}")
    df = pd.concat(kept_chunks, ignore_index=True) if kept_chunks else pd.DataFrame(columns=PROV_SVC_USECOLS)
    return df, totals


def extract_cms_year(
    release: CmsYearRelease,
    filtered_csv_path: Path | None = None,
    raw_csv_path: Path | None = None,
    chunksize: int = PROV_SVC_CHUNKSIZE,
    stream_attempts: int = PROV_SVC_STREAM_ATTEMPTS,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Read a CMS annual Provider & Service CSV in pandas chunks (streaming, local file or cache).

    A cached filtered extract is reused only when its stats record the same download URL
    and the same catalog `modified` date as the release being loaded now, and the file
    still holds the row count and the number of distinct NPIs recorded when it was made.
    Otherwise the year is read from the source again.
    """
    t0 = time.time()
    stats_sidecar = (filtered_csv_path.parent / f"stats_{release.year}.json") if filtered_csv_path else None

    prior = _cached_extract_matches(stats_sidecar, release) if (filtered_csv_path and filtered_csv_path.exists()) else None
    if prior is not None:
        df = pd.read_csv(filtered_csv_path, dtype=str, low_memory=False)
        # Re-apply strict filter invariants even on cached filtered CSVs
        df, stats = filter_prov_svc_dataframe_chunk(df)
        cached_npis = int(df["Rndrng_NPI"].nunique()) if len(df) else 0
        if len(df) != prior.get("primary_kept_rows") or cached_npis != prior.get("unique_npis"):
            prior = None
    if prior is not None:
        assert_unique_source_keys(df, release.year)
        for k in ("total_rows", "ent_i_rows", "ortho_neuro_rows", "pos_f_rows", "addon_excluded_rows"):
            if k in prior:
                stats[k] = prior[k]
        stats["year"] = release.year
        stats["source_mode"] = "cached_filtered"
        stats["csv_url"] = prior["csv_url"]
        stats["modified"] = prior["modified"]
        stats["elapsed_sec"] = round(time.time() - t0, 2)
        stats["unique_npis"] = int(df["Rndrng_NPI"].nunique()) if len(df) else 0
        df["data_year"] = release.year
        return df, stats

    if raw_csv_path and raw_csv_path.exists():
        totals = {k: 0 for k in _FUNNEL_KEYS}
        kept_chunks: list[pd.DataFrame] = []
        reader = pd.read_csv(
            raw_csv_path,
            usecols=PROV_SVC_USECOLS,
            dtype=str,
            chunksize=chunksize,
            low_memory=False,
        )
        for chunk in reader:
            kept, st = filter_prov_svc_dataframe_chunk(chunk)
            for k, v in st.items():
                totals[k] += v
            if len(kept) > 0:
                kept_chunks.append(kept)
        df = pd.concat(kept_chunks, ignore_index=True) if kept_chunks else pd.DataFrame(columns=PROV_SVC_USECOLS)
        assert_unique_source_keys(df, release.year)
        source_mode = "local_raw"
    else:
        attempts = max(1, int(stream_attempts))
        for attempt in range(1, attempts + 1):
            try:
                df, totals = _stream_filtered_rows(release.csv_url, chunksize)
                assert_unique_source_keys(df, release.year)
                break
            except Exception as exc:  # noqa: BLE001 - any failed attempt restarts the year from row one
                if attempt == attempts:
                    raise RuntimeError(
                        f"Failed streaming CMS {release.year} CSV after {attempts} attempts: {exc}"
                    ) from exc
                time.sleep(15 * attempt)
        source_mode = "streamed_http"

    if filtered_csv_path:
        filtered_csv_path.parent.mkdir(parents=True, exist_ok=True)
        if stats_sidecar is not None and stats_sidecar.exists():
            stats_sidecar.unlink()
        df.to_csv(filtered_csv_path, index=False)

    df["data_year"] = release.year
    totals["year"] = release.year
    totals["source_mode"] = source_mode
    totals["csv_url"] = release.csv_url
    totals["modified"] = release.modified
    totals["elapsed_sec"] = round(time.time() - t0, 2)
    totals["unique_npis"] = int(df["Rndrng_NPI"].nunique()) if len(df) else 0
    if stats_sidecar is not None:
        stats_sidecar.write_text(json.dumps(totals, indent=2), encoding="utf-8")
    return df, totals


def load_dac_records_for_npis(
    dac_csv_path: Path,
    target_npis: set[str],
    chunksize: int = DAC_NDF_CHUNKSIZE,
) -> tuple[pd.DataFrame, dict[str, int]]:
    """Read CMS Doctors & Clinicians NDF in chunks, keeping only rows matching spine surgeon NPIs."""
    total_rows = 0
    kept_chunks: list[pd.DataFrame] = []
    reader = pd.read_csv(
        dac_csv_path,
        usecols=DAC_NDF_USECOLS,
        dtype=str,
        chunksize=chunksize,
        low_memory=False,
    )
    for chunk in reader:
        total_rows += len(chunk)
        npi_clean = chunk["NPI"].astype(str).str.strip()
        m = npi_clean.isin(target_npis)
        if m.any():
            sub = chunk[m].copy()
            sub["NPI"] = npi_clean[m]
            kept_chunks.append(sub)

    df = pd.concat(kept_chunks, ignore_index=True) if kept_chunks else pd.DataFrame(columns=DAC_NDF_USECOLS)
    stats = {
        "dac_total_rows_scanned": total_rows,
        "dac_matched_rows": len(df),
        "dac_matched_unique_npis": int(df["NPI"].nunique()) if len(df) else 0,
    }
    return df, stats


def build_all_tables(
    prov_svc_df: pd.DataFrame,
    dac_df: pd.DataFrame,
    zip_df: pd.DataFrame,
) -> dict[str, pd.DataFrame]:
    """Transform filtered CMS Prov_Svc + DAC NDF + ZIP centroids into normalized Postgres tables."""
    if prov_svc_df.empty:
        raise ValueError("Filtered CMS Provider & Service DataFrame is empty; refusing to build tables.")

    df = prov_svc_df.copy()
    df["npi"] = df["Rndrng_NPI"].astype(str).str.strip()
    df["data_year"] = df["data_year"].astype(int)
    df["hcpcs_cd"] = df["HCPCS_Cd"].astype(str).str.strip().str.upper()

    # Defense-in-depth invariants
    bad_ent = df[df["Rndrng_Prvdr_Ent_Cd"] != REQUIRED_ENTITY_TYPE_CODE]
    if len(bad_ent) > 0:
        raise AssertionError(f"Found {len(bad_ent)} non-Individual entity rows after filtering.")
    bad_addons = df[df["hcpcs_cd"].isin(EXCLUDED_ADDON_CPTS)]
    if len(bad_addons) > 0:
        raise AssertionError(f"Found {len(bad_addons)} excluded add-on CPT rows after filtering.")
    unknown_cpts = set(df["hcpcs_cd"].unique()) - PRIMARY_INDEX_CPTS
    if unknown_cpts:
        raise AssertionError(f"Found unexpected CPT codes outside primary index list: {unknown_cpts}")
    # Every kept row is a facility row, so one NPI, year and code must appear only once
    dup_keys = df.duplicated(subset=["npi", "data_year", "hcpcs_cd"], keep=False)
    if dup_keys.any():
        raise AssertionError(
            f"Found {int(dup_keys.sum())} rows repeating an NPI, year and CPT code; refusing to add them together."
        )

    df["cpt_group"] = df["hcpcs_cd"].map(CPT_TO_GROUP)
    df["tot_benes"] = pd.to_numeric(df["Tot_Benes"], errors="raise").round().astype(int)
    df["tot_srvcs"] = pd.to_numeric(df["Tot_Srvcs"], errors="raise").round(1)
    df["tot_bene_day_srvcs"] = pd.to_numeric(df["Tot_Bene_Day_Srvcs"], errors="raise").round().astype(int)

    if (df["tot_benes"] < CMS_MIN_UNSUPPRESSED_BENES).any():
        raise AssertionError("Found Tot_Benes < 11 after CMS suppression filter.")

    # 1. surgeon_cpt_yearly: unique at (npi, data_year, hcpcs_cd)
    cpt_yearly = (
        df.groupby(["npi", "data_year", "hcpcs_cd", "cpt_group"], as_index=False)
        .agg(
            tot_benes=("tot_benes", "sum"),
            tot_srvcs=("tot_srvcs", "sum"),
            tot_bene_day_srvcs=("tot_bene_day_srvcs", "sum"),
        )
        .sort_values(["npi", "data_year", "hcpcs_cd"])
        .reset_index(drop=True)
    )
    # Round primary surgery integer counts from Tot_Srvcs (exact integers in CMS spine codes)
    cpt_yearly["srvcs_int"] = cpt_yearly["tot_srvcs"].round().astype(int)

    # 2. surgeon_yearly_metrics: preserve NULL (never 0) when a CPT group is CMS-suppressed (<11)
    grp_yr = (
        cpt_yearly.groupby(["npi", "data_year", "cpt_group"])["srvcs_int"]
        .sum()
        .unstack(fill_value=None)
    )
    for col in ("lumbar_decomp", "lumbar_fusion", "cervical_decomp", "cervical_cdr", "cervical_fusion"):
        if col not in grp_yr.columns:
            grp_yr[col] = pd.NA

    acdf_yr = (
        cpt_yearly[cpt_yearly["hcpcs_cd"] == ACDF_CPT_CODE]
        .set_index(["npi", "data_year"])["srvcs_int"]
    )
    grp_yr["cervical_acdf"] = grp_yr.index.map(acdf_yr)

    yearly_rows: list[dict[str, Any]] = []
    for (npi, data_year), row in grp_yr.iterrows():
        ld = None if pd.isna(row["lumbar_decomp"]) else int(row["lumbar_decomp"])
        lf = None if pd.isna(row["lumbar_fusion"]) else int(row["lumbar_fusion"])
        lt = None if (ld is None and lf is None) else (ld or 0) + (lf or 0)
        l_ratio = round_ratio(ld, lf)
        l_pct = round_pct(ld, lf)

        cd = None if pd.isna(row["cervical_decomp"]) else int(row["cervical_decomp"])
        cf = None if pd.isna(row["cervical_fusion"]) else int(row["cervical_fusion"])
        ca = None if pd.isna(row["cervical_acdf"]) else int(row["cervical_acdf"])
        ccdr = None if pd.isna(row["cervical_cdr"]) else int(row["cervical_cdr"])
        ct = None if (cd is None and cf is None) else (cd or 0) + (cf or 0)
        c_ratio = round_ratio(cd, cf)
        c_pct = round_pct(cd, cf)

        yearly_rows.append({
            "npi": npi,
            "data_year": int(data_year),
            "lumbar_decomp": ld,
            "lumbar_decomp_suppressed": ld is None,
            "lumbar_fusion": lf,
            "lumbar_fusion_suppressed": lf is None,
            "lumbar_total": lt,
            "lumbar_has_suppressed": (ld is None) or (lf is None),
            "lumbar_ratio": f"{l_ratio:.2f}" if l_ratio is not None else None,
            "lumbar_decomp_pct": f"{l_pct:.1f}" if l_pct is not None else None,
            "cervical_decomp": cd,
            "cervical_decomp_suppressed": cd is None,
            "cervical_fusion": cf,
            "cervical_fusion_suppressed": cf is None,
            "cervical_acdf": ca,
            "cervical_acdf_suppressed": ca is None,
            "cervical_cdr": ccdr,
            "cervical_cdr_suppressed": ccdr is None,
            "cervical_total": ct,
            "cervical_has_suppressed": (cd is None) or (cf is None),
            "cervical_ratio": f"{c_ratio:.2f}" if c_ratio is not None else None,
            "cervical_decomp_pct": f"{c_pct:.1f}" if c_pct is not None else None,
        })

    yearly_metrics = pd.DataFrame(yearly_rows).sort_values(["npi", "data_year"]).reset_index(drop=True)

    # 3. surgeon_multiyear_metrics: pooled across all available years. Each pooled count sums
    #    the years CMS published it; the two counts of a ratio may cover different years, so the
    #    number of years with both counts published is kept beside them.
    multi_rows: list[dict[str, Any]] = []
    for npi, g in yearly_metrics.groupby("npi", sort=True):
        years_min = int(g["data_year"].min())
        years_max = int(g["data_year"].max())
        years_active = int(len(g))
        span_years = years_max - years_min + 1

        ld_vals = g["lumbar_decomp"].dropna().astype(int)
        lf_vals = g["lumbar_fusion"].dropna().astype(int)
        ld_tot = int(ld_vals.sum()) if len(ld_vals) > 0 else None
        lf_tot = int(lf_vals.sum()) if len(lf_vals) > 0 else None
        l_tot = None if (ld_tot is None and lf_tot is None) else (ld_tot or 0) + (lf_tot or 0)
        l_ratio = round_ratio(ld_tot, lf_tot)
        l_pct = round_pct(ld_tot, lf_tot)
        # Coverage is judged over the surgeon's whole span (first to last year with any
        # reported spine procedure), so a year with no row at all counts as unreported.
        l_both = int((g["lumbar_decomp"].notna() & g["lumbar_fusion"].notna()).sum())
        l_has_supp = bool(l_both < span_years)

        cd_vals = g["cervical_decomp"].dropna().astype(int)
        cf_vals = g["cervical_fusion"].dropna().astype(int)
        ca_vals = g["cervical_acdf"].dropna().astype(int)
        ccdr_vals = g["cervical_cdr"].dropna().astype(int)

        cd_tot = int(cd_vals.sum()) if len(cd_vals) > 0 else None
        cf_tot = int(cf_vals.sum()) if len(cf_vals) > 0 else None
        ca_tot = int(ca_vals.sum()) if len(ca_vals) > 0 else None
        ccdr_tot = int(ccdr_vals.sum()) if len(ccdr_vals) > 0 else None
        c_tot = None if (cd_tot is None and cf_tot is None) else (cd_tot or 0) + (cf_tot or 0)
        c_ratio = round_ratio(cd_tot, cf_tot)
        c_pct = round_pct(cd_tot, cf_tot)
        c_both = int((g["cervical_decomp"].notna() & g["cervical_fusion"].notna()).sum())
        c_has_supp = bool(c_both < span_years)

        combined_total = (l_tot or 0) + (c_tot or 0) + (ccdr_tot or 0)

        multi_rows.append({
            "npi": npi,
            "years_min": years_min,
            "years_max": years_max,
            "years_active": years_active,
            "lumbar_decomp_total": ld_tot,
            "lumbar_decomp_suppressed": ld_tot is None,
            "lumbar_decomp_years_reported": int(len(ld_vals)),
            "lumbar_fusion_total": lf_tot,
            "lumbar_fusion_suppressed": lf_tot is None,
            "lumbar_fusion_years_reported": int(len(lf_vals)),
            "lumbar_total": l_tot,
            "lumbar_has_suppressed_years": l_has_supp,
            "lumbar_years_both_reported": l_both,
            "lumbar_ratio": f"{l_ratio:.2f}" if l_ratio is not None else None,
            "lumbar_decomp_pct": f"{l_pct:.1f}" if l_pct is not None else None,
            "cervical_decomp_total": cd_tot,
            "cervical_decomp_suppressed": cd_tot is None,
            "cervical_decomp_years_reported": int(len(cd_vals)),
            "cervical_fusion_total": cf_tot,
            "cervical_fusion_suppressed": cf_tot is None,
            "cervical_fusion_years_reported": int(len(cf_vals)),
            "cervical_acdf_total": ca_tot,
            "cervical_acdf_suppressed": ca_tot is None,
            "cervical_cdr_total": ccdr_tot,
            "cervical_cdr_suppressed": ccdr_tot is None,
            "cervical_total": c_tot,
            "cervical_has_suppressed_years": c_has_supp,
            "cervical_years_both_reported": c_both,
            "cervical_ratio": f"{c_ratio:.2f}" if c_ratio is not None else None,
            "cervical_decomp_pct": f"{c_pct:.1f}" if c_pct is not None else None,
            "combined_spine_total": combined_total,
        })

    multiyear_metrics = pd.DataFrame(multi_rows).sort_values("npi").reset_index(drop=True)

    # 4. surgeons directory (latest CMS Prov_Svc baseline enriched by DAC NDF + ZIP5 lat/lng)
    latest_cms = (
        df.sort_values(["npi", "data_year", "tot_srvcs"], ascending=[True, False, False])
        .drop_duplicates(subset=["npi"], keep="first")
        .set_index("npi")
    )
    # Every Medicare credential a surgeon's kept rows carry, newest row first
    medicare_creds_by_npi: dict[str, list[Any]] = {
        npi: list(vals)
        for npi, vals in df.sort_values(["npi", "data_year", "tot_srvcs"], ascending=[True, False, False])
        .groupby("npi", sort=False)["Rndrng_Prvdr_Crdntls"]
    }
    year_bounds = (
        df.groupby("npi")["data_year"]
        .agg(first_data_year="min", last_data_year="max", active_years_count="nunique")
    )

    dac_by_npi: dict[str, list[dict[str, Any]]] = {}
    if not dac_df.empty:
        for rec in dac_df.to_dict("records"):
            npi = str(rec["NPI"]).strip()
            dac_by_npi.setdefault(npi, []).append(rec)

    zip_lookup = {
        r["zip5"]: (float(r["latitude"]), float(r["longitude"]))
        for r in zip_df.to_dict("records")
    }

    surgeon_rows: list[dict[str, Any]] = []
    for npi, cms_row in latest_cms.iterrows():
        cms_zip5 = normalize_zip5(cms_row.get("Rndrng_Prvdr_Zip5"))
        cms_state = clean_str(cms_row.get("Rndrng_Prvdr_State_Abrvtn"))
        if cms_state:
            cms_state = cms_state.upper()[:2]

        dac_candidates = dac_by_npi.get(npi, [])
        chosen_dac = None
        if dac_candidates:
            def _score_dac(rec: dict[str, Any]) -> tuple[int, str, str, str]:
                dz = normalize_zip5(rec.get("ZIP Code"))
                ds = clean_str(rec.get("State"))
                ds = ds.upper()[:2] if ds else ""
                _, ph_digits = normalize_phone(rec.get("Telephone Number"))
                adr1 = clean_str(rec.get("adr_ln_1")) or ""
                fac = clean_str(rec.get("Facility Name")) or ""
                score = 0
                if cms_zip5 and dz == cms_zip5:
                    score += 100
                if cms_state and ds == cms_state:
                    score += 50
                if dz and dz in zip_lookup:
                    score += 30
                if ph_digits:
                    score += 20
                if adr1:
                    score += 15
                if fac:
                    score += 5
                # Higher score first; deterministic alphabetical tie-break (inverted via separate sort)
                return (-score, dz or "99999", adr1, ph_digits or "")

            dac_candidates_sorted = sorted(dac_candidates, key=_score_dac)
            # Prefer the best-scored location whose ZIP has a centroid, so the address and
            # the map point come from the same record
            chosen_dac = next(
                (c for c in dac_candidates_sorted if normalize_zip5(c.get("ZIP Code")) in zip_lookup),
                dac_candidates_sorted[0],
            )

        first_name = clean_str(cms_row.get("Rndrng_Prvdr_First_Name")) or (
            smart_title(chosen_dac.get("Provider First Name")) if chosen_dac else None
        ) or ""
        middle_name = clean_str(cms_row.get("Rndrng_Prvdr_MI")) or (
            clean_str(chosen_dac.get("Provider Middle Name")) if chosen_dac else None
        )
        last_name = clean_str(cms_row.get("Rndrng_Prvdr_Last_Org_Name")) or (
            smart_title(chosen_dac.get("Provider Last Name")) if chosen_dac else None
        ) or ""
        name_suffix = normalize_name_suffix(chosen_dac.get("suff")) if chosen_dac else None
        last_name, name_suffix = split_embedded_suffix(last_name, name_suffix)
        credentials, medicare_credentials, clinician_file_credentials, credentials_conflict = resolve_credentials(
            medicare_creds_by_npi.get(npi, []),
            [chosen_dac.get("Cred")] if chosen_dac else [],
        )

        # Build clean display name
        name_parts = [p for p in (first_name, last_name) if p]
        base_name = " ".join(name_parts)
        if name_suffix:
            base_name = f"{base_name} {name_suffix}"
        full_name = f"{base_name}, {credentials}" if credentials else base_name

        cms_specialty = clean_str(cms_row.get("Rndrng_Prvdr_Type")) or "Orthopedic Surgery"
        primary_specialty = smart_title(chosen_dac.get("pri_spec")) if chosen_dac else cms_specialty
        if not primary_specialty:
            primary_specialty = cms_specialty

        sec_specs: list[str] = []
        if chosen_dac:
            for k in ("sec_spec_1", "sec_spec_2", "sec_spec_3", "sec_spec_4"):
                sv = smart_title(chosen_dac.get(k))
                if sv and sv not in sec_specs and sv.lower() != primary_specialty.lower():
                    sec_specs.append(sv)

        gender = clean_str(chosen_dac.get("gndr")) if chosen_dac else None
        if gender:
            gender = gender.upper()[:1]
        med_school = smart_title(chosen_dac.get("Med_sch")) if chosen_dac else None
        if med_school and med_school.upper() == "OTHER":
            med_school = "Other"
        grad_yr_raw = clean_str(chosen_dac.get("Grd_yr")) if chosen_dac else None
        grad_year = int(grad_yr_raw) if (grad_yr_raw and grad_yr_raw.isdigit() and 1930 <= int(grad_yr_raw) <= 2035) else None

        # The address, ZIP and coordinates always come from one record. The clinician file's
        # location is used when its ZIP has a centroid; otherwise the whole CMS address is used
        # when that ZIP has one; if neither does, the clinician file's address is kept with no
        # coordinates (left out of radius searches rather than placed at another ZIP).
        dac_zip5 = normalize_zip5(chosen_dac.get("ZIP Code")) if chosen_dac else None
        cms_zip_mapped = bool(cms_zip5) and cms_zip5 in zip_lookup
        use_dac_address = bool(chosen_dac) and (
            (dac_zip5 is not None and dac_zip5 in zip_lookup) or not cms_zip_mapped
        )

        if use_dac_address:
            facility_name = smart_title(chosen_dac.get("Facility Name"))
            adr1 = smart_title(chosen_dac.get("adr_ln_1"))
            ln2_suppressed = clean_str(chosen_dac.get("ln_2_sprs")) == "Y"
            adr2 = None if ln2_suppressed else smart_title(chosen_dac.get("adr_ln_2"))
            city = smart_title(chosen_dac.get("City/Town")) or smart_title(cms_row.get("Rndrng_Prvdr_City"))
            state_code = (clean_str(chosen_dac.get("State")) or cms_state or "")[:2].upper() or None
            zip5 = dac_zip5
            phone, phone_digits = normalize_phone(chosen_dac.get("Telephone Number"))
            address_source = "dac_ndf"
        else:
            facility_name = None
            adr1 = smart_title(cms_row.get("Rndrng_Prvdr_St1"))
            adr2 = smart_title(cms_row.get("Rndrng_Prvdr_St2"))
            city = smart_title(cms_row.get("Rndrng_Prvdr_City"))
            state_code = cms_state
            zip5 = cms_zip5
            phone, phone_digits = None, None
            address_source = "cms_prov_svc"

        coords = zip_lookup.get(zip5) if zip5 else None
        lat, lng = coords if coords else (None, None)

        search_tokens = [
            first_name,
            last_name,
            city or "",
            state_code or "",
            cms_specialty,
            primary_specialty or "",
        ]
        search_name = re.sub(r"[^a-z0-9\s\-]+", " ", " ".join(search_tokens).lower())
        search_name = re.sub(r"\s+", " ", search_name).strip()

        yb = year_bounds.loc[npi]
        surgeon_rows.append({
            "npi": npi,
            "entity_type_code": REQUIRED_ENTITY_TYPE_CODE,
            "first_name": first_name,
            "middle_name": middle_name,
            "last_name": last_name,
            "name_suffix": name_suffix,
            "credentials": credentials,
            "medicare_credentials": medicare_credentials,
            "clinician_file_credentials": clinician_file_credentials,
            "credentials_conflict": credentials_conflict,
            "full_name": full_name,
            "search_name": search_name,
            "gender": gender,
            "cms_specialty": cms_specialty,
            "primary_specialty": primary_specialty,
            "secondary_specialties": sec_specs,
            "medical_school": med_school,
            "graduation_year": grad_year,
            "facility_name": facility_name,
            "address_line_1": adr1,
            "address_line_2": adr2,
            "city": city,
            "state_code": state_code,
            "zip5": zip5,
            "phone": phone,
            "phone_digits": phone_digits,
            "latitude": lat,
            "longitude": lng,
            "address_source": address_source,
            "dac_location_count": len(dac_candidates),
            "first_data_year": int(yb["first_data_year"]),
            "last_data_year": int(yb["last_data_year"]),
            "active_years_count": int(yb["active_years_count"]),
        })

    surgeons_df = pd.DataFrame(surgeon_rows).sort_values("npi").reset_index(drop=True)

    return {
        "zip_centroids": zip_df,
        "surgeons": surgeons_df,
        "surgeon_cpt_yearly": cpt_yearly.drop(columns=["srvcs_int"]),
        "surgeon_yearly_metrics": yearly_metrics,
        "surgeon_multiyear_metrics": multiyear_metrics,
    }
