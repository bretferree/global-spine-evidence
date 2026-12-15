"""Central configuration and clinical CPT definitions for GlobalSpineEvidence.org ETL."""

from __future__ import annotations

# Official public data catalog endpoints (no login or API key required)
CMS_DATA_CATALOG_URL = "https://data.cms.gov/data.json"
CMS_PROV_SVC_TITLE_PREFIX = "Medicare Physician & Other Practitioners - by Provider and Service"

CMS_DAC_NDF_METADATA_URL = (
    "https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/mj5m-pzi6"
    "?show-reference-ids=true"
)

CENSUS_ZCTA_GAZETTEER_URLS = [
    ("census_zcta_2025", "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip"),
    ("census_zcta_2024", "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip"),
]
GEONAMES_US_ZIP_URL = "https://download.geonames.org/export/zip/US.zip"

# Default multi-year window (all CMS releases from 2019 onward, e.g., 2019-2024+)
DEFAULT_MIN_YEAR = 2019

# Strict CMS Provider & Setting Filters (Technical Specification Section 2)
REQUIRED_ENTITY_TYPE_CODE = "I"  # Individual Type-1 NPIs only (excludes Type-2 groups/hospitals)
ALLOWED_PROVIDER_TYPES = frozenset({"Orthopedic Surgery", "Neurosurgery"})
REQUIRED_PLACE_OF_SERVICE = "F"  # Facility surgical claims only

# CMS <11 Privacy Suppression Threshold
CMS_MIN_UNSUPPRESSED_BENES = 11

# Primary Index CPT Code Definitions (Technical Specification Section 3)
CPT_GROUPS: dict[str, tuple[str, ...]] = {
    "lumbar_decomp": ("63047", "63030", "63005", "63017"),
    "lumbar_fusion": ("22633", "22630", "22612", "22558"),
    "cervical_decomp": ("63020", "63045", "63001", "63015"),
    "cervical_cdr": ("22856",),
    "cervical_fusion": ("22551", "22554", "22600"),
}

# Tab 3 specific single-code procedure (ACDF Neck Fusion = 22551 alone)
ACDF_CPT_CODE = "22551"
CERVICAL_CDR_CPT_CODE = "22856"

# Explicit Multilevel Add-On Codes to Exclude (Avoiding Double-Counting)
EXCLUDED_ADDON_CPTS = frozenset({
    "63048",
    "63035",
    "22634",
    "22632",
    "22614",
    "22840",
    "22842",
    "22853",
})

# Reverse lookup: CPT code -> group name
CPT_TO_GROUP: dict[str, str] = {
    code: group for group, codes in CPT_GROUPS.items() for code in codes
}
PRIMARY_INDEX_CPTS: frozenset[str] = frozenset(CPT_TO_GROUP.keys())

# Sanity invariant: primary index codes and excluded add-on codes must never overlap
assert PRIMARY_INDEX_CPTS.isdisjoint(EXCLUDED_ADDON_CPTS), (
    f"Primary CPT codes overlap excluded add-on codes: {PRIMARY_INDEX_CPTS & EXCLUDED_ADDON_CPTS}"
)

# Columns required from CMS Medicare Physician & Other Practitioners - by Provider and Service
PROV_SVC_USECOLS = [
    "Rndrng_NPI",
    "Rndrng_Prvdr_Last_Org_Name",
    "Rndrng_Prvdr_First_Name",
    "Rndrng_Prvdr_MI",
    "Rndrng_Prvdr_Crdntls",
    "Rndrng_Prvdr_Ent_Cd",
    "Rndrng_Prvdr_St1",
    "Rndrng_Prvdr_St2",
    "Rndrng_Prvdr_City",
    "Rndrng_Prvdr_State_Abrvtn",
    "Rndrng_Prvdr_Zip5",
    "Rndrng_Prvdr_Type",
    "HCPCS_Cd",
    "Place_Of_Srvc",
    "Tot_Benes",
    "Tot_Srvcs",
    "Tot_Bene_Day_Srvcs",
]

# Columns required from CMS Doctors and Clinicians National Downloadable File (DAC NDF)
DAC_NDF_USECOLS = [
    "NPI",
    "Provider Last Name",
    "Provider First Name",
    "Provider Middle Name",
    "suff",
    "gndr",
    "Cred",
    "Med_sch",
    "Grd_yr",
    "pri_spec",
    "sec_spec_1",
    "sec_spec_2",
    "sec_spec_3",
    "sec_spec_4",
    "Facility Name",
    "adr_ln_1",
    "adr_ln_2",
    "ln_2_sprs",
    "City/Town",
    "State",
    "ZIP Code",
    "Telephone Number",
]

# Default chunk sizes for low-memory streaming ETL
PROV_SVC_CHUNKSIZE = 250_000
DAC_NDF_CHUNKSIZE = 250_000

# A failed annual stream is restarted from the first row with fresh counters this many times
PROV_SVC_STREAM_ATTEMPTS = 3

# A file download that CMS's server answers with 429 (too many requests) or 503 is tried again,
# waiting longer each time (or as long as the server's Retry-After asks), for up to this long in all
DOWNLOAD_RETRY_MAX_SECONDS = 30 * 60
# Upper bound on tries within that time; the waits double from 1 second up to 10 minutes
DOWNLOAD_RETRY_COUNT = 30

# PostgreSQL advisory lock shared by staging and publishing (same number in sql/002_views_and_functions.sql)
ETL_ADVISORY_LOCK_ID = 727274001

# Default Tab 2 motion-preserving thresholds (Technical Specification Section 4)
TAB2_LUMBAR_MIN_RATIO = 3.0
TAB2_CERVICAL_MIN_RATIO = 1.5
TAB2_MIN_MULTIYEAR_VOLUME = 15
