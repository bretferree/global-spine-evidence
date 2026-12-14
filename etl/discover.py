"""Dynamic discovery of official CMS and ZIP geolocation download URLs."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
from dataclasses import dataclass
from typing import Any
import requests

from etl.config import (
    CENSUS_ZCTA_GAZETTEER_URLS,
    CMS_DAC_NDF_METADATA_URL,
    CMS_DATA_CATALOG_URL,
    CMS_PROV_SVC_TITLE_PREFIX,
    DEFAULT_MIN_YEAR,
    GEONAMES_US_ZIP_URL,
)

DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) GlobalSpineEvidence-ETL/1.0",
    "Accept": "application/json, text/csv, */*",
}


@dataclass(frozen=True)
class CmsYearRelease:
    year: int
    title: str
    csv_url: str
    api_dataset_id: str | None
    modified: str | None


@dataclass(frozen=True)
class DacRelease:
    title: str
    csv_url: str
    modified: str | None
    released: str | None


def _curl_binary() -> str:
    """Return platform curl binary ('curl.exe' on Windows, 'curl' on Linux/macOS)."""
    for candidate in ("curl.exe", "curl"):
        if shutil.which(candidate):
            return candidate
    raise RuntimeError("curl is required for reliable CMS downloads but was not found on PATH.")


def fetch_json(url: str, timeout: int = 90) -> dict[str, Any]:
    """Fetch JSON via requests, falling back to curl if a CDN blocks Python TLS."""
    try:
        resp = requests.get(url, headers=DEFAULT_HEADERS, timeout=timeout)
        if resp.status_code == 200:
            return resp.json()
    except requests.RequestException:
        pass

    proc = subprocess.run(
        # --globoff: square brackets in a query (filter[...]) are part of the URL, not a curl range
        [_curl_binary(), "-fsSL", "--globoff", "--retry", "3", "--retry-delay", "5", url],
        capture_output=True,
        text=True,
        timeout=timeout + 30,
        check=True,
    )
    return json.loads(proc.stdout)


def _extract_year_from_dataset(ds: dict[str, Any], dist: dict[str, Any]) -> int | None:
    temporal = dist.get("temporal")
    if isinstance(temporal, list) and temporal:
        start = str(temporal[0].get("startDate", ""))
        m = re.match(r"^(\d{4})-", start)
        if m:
            return int(m.group(1))
    title = str(ds.get("title", ""))
    m = re.search(r":\s*(\d{4})-", title)
    if m:
        return int(m.group(1))
    return None


def _extract_dataset_uuid(identifier: str | None) -> str | None:
    if not identifier:
        return None
    m = re.search(r"/dataset/([0-9a-f\-]{36})/", identifier, re.IGNORECASE)
    return m.group(1) if m else None


def discover_cms_prov_svc_releases(
    min_year: int = DEFAULT_MIN_YEAR,
    max_year: int | None = None,
    years: list[int] | None = None,
) -> list[CmsYearRelease]:
    """Discover all annual CMS Provider & Service CSV URLs from data.cms.gov/data.json."""
    catalog = fetch_json(CMS_DATA_CATALOG_URL, timeout=120)
    by_year: dict[int, CmsYearRelease] = {}

    for ds in catalog.get("dataset", []):
        title = str(ds.get("title", ""))
        if not title.startswith(CMS_PROV_SVC_TITLE_PREFIX):
            continue
        for dist in ds.get("distribution", []):
            dl = dist.get("downloadURL")
            fmt = str(dist.get("format", "")).upper()
            media = str(dist.get("mediaType", "")).lower()
            if not dl or (fmt != "CSV" and "csv" not in media):
                continue
            year = _extract_year_from_dataset(ds, dist)
            if year is None:
                continue
            if years is not None:
                if year not in years:
                    continue
            else:
                if year < min_year:
                    continue
                if max_year is not None and year > max_year:
                    continue

            candidate = CmsYearRelease(
                year=year,
                title=title,
                csv_url=str(dl),
                api_dataset_id=_extract_dataset_uuid(ds.get("identifier")),
                modified=ds.get("modified"),
            )
            prev = by_year.get(year)
            if prev is None or (candidate.modified or "") >= (prev.modified or ""):
                by_year[year] = candidate

    return [by_year[y] for y in sorted(by_year.keys())]


def discover_dac_ndf_release() -> DacRelease:
    """Discover the latest CMS Doctors and Clinicians National Downloadable File CSV URL."""
    meta = fetch_json(CMS_DAC_NDF_METADATA_URL, timeout=60)
    for dist in meta.get("distribution", []):
        data = dist.get("data", dist)
        dl = data.get("downloadURL")
        if dl and str(dl).lower().endswith(".csv"):
            return DacRelease(
                title=str(meta.get("title", "National Downloadable File")),
                csv_url=str(dl),
                modified=meta.get("modified"),
                released=meta.get("released"),
            )
    raise RuntimeError("Could not locate CSV downloadURL in CMS Doctors & Clinicians metadata.")


def remote_identity(url: str) -> dict[str, Any]:
    """Return a URL with its HTTP Last-Modified, ETag and Content-Length, used to decide cache reuse."""
    ident: dict[str, Any] = {"url": url, "last_modified": None, "etag": None, "content_length": None}
    try:
        resp = requests.head(url, headers=DEFAULT_HEADERS, timeout=30, allow_redirects=True)
        if resp.status_code == 200:
            ident["last_modified"] = resp.headers.get("Last-Modified")
            ident["etag"] = resp.headers.get("ETag")
            ident["content_length"] = resp.headers.get("Content-Length")
    except requests.RequestException:
        pass
    return ident


def discover_zip_sources() -> dict[str, str]:
    """Select the newest reachable Census ZCTA Gazetteer ZIP URL plus GeoNames US ZIP URL."""
    census_source = None
    census_url = None
    for label, url in CENSUS_ZCTA_GAZETTEER_URLS:
        try:
            resp = requests.head(url, headers=DEFAULT_HEADERS, timeout=20, allow_redirects=True)
            if resp.status_code == 200:
                census_source = label
                census_url = url
                break
        except requests.RequestException:
            continue

    if not census_url:
        census_source, census_url = CENSUS_ZCTA_GAZETTEER_URLS[0]

    return {
        "census_source": census_source,
        "census_url": census_url,
        "geonames_url": GEONAMES_US_ZIP_URL,
    }
