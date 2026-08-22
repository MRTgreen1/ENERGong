"""One-time (rerunnable) extraction: spreadsheet -> checked-in JSON.

Reads `data/Wollongong LGA electricity consumption 21-22.xlsx` and writes
`app/seed/postcode_energy_stats.json`. Not part of the running application —
the app only ever reads the generated JSON, never the spreadsheet. Rerun
this script (and re-commit the JSON) if the source spreadsheet changes.

Usage: uv run python scripts/extract_postcode_energy_stats.py
"""

import json
import logging
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import openpyxl

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
SOURCE_XLSX = REPO_ROOT / "data" / "Wollongong LGA electricity consumption 21-22.xlsx"
OUTPUT_JSON = (
    Path(__file__).resolve().parent.parent
    / "app"
    / "seed"
    / "postcode_energy_stats.json"
)

# Sheet layout (see plan notes): row 1 = group headers, row 2 = column
# headers, data from row 3. Columns A-G are the MWh block (Postcode, Total,
# Domestic & Controlled Load, Domestic, Controlled Load, Commercial,
# Industrial); columns I-O repeat the same shape for Customer Numbers.
# "Domestic & Controlled Load" (columns C/K) is dropped — it's exactly
# Domestic + Controlled Load, redundant with the two components we keep.
PERIOD = "2021/22"


def _round(value: float) -> str:
    # Stored as a JSON string so json.load -> Decimal(str) round-trips
    # exactly, with no float artifacts.
    return str(Decimal(str(value)).quantize(Decimal("0.001"), rounding=ROUND_HALF_UP))


def main() -> None:
    workbook = openpyxl.load_workbook(SOURCE_XLSX, data_only=True)
    sheet = workbook["Sheet1"]

    rows = []
    for row in sheet.iter_rows(min_row=3, max_row=sheet.max_row, values_only=True):
        (
            postcode,
            total_mwh,
            _domestic_and_controlled_load_mwh,
            domestic_mwh,
            controlled_load_mwh,
            commercial_mwh,
            industrial_mwh,
            _blank,
            _postcode_2,
            total_customers,
            _domestic_and_controlled_load_customers,
            domestic_customers,
            controlled_load_customers,
            commercial_customers,
            industrial_customers,
        ) = row

        rows.append(
            {
                "postcode": str(postcode),
                "period": PERIOD,
                "total_mwh": _round(total_mwh),
                "domestic_mwh": _round(domestic_mwh),
                "controlled_load_mwh": _round(controlled_load_mwh),
                "commercial_mwh": _round(commercial_mwh),
                "industrial_mwh": _round(industrial_mwh),
                "total_customers": int(total_customers),
                "domestic_customers": int(domestic_customers),
                "controlled_load_customers": int(controlled_load_customers),
                "commercial_customers": int(commercial_customers),
                "industrial_customers": int(industrial_customers),
            }
        )

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(rows, indent=2) + "\n")
    logger.info("Wrote %d postcodes to %s", len(rows), OUTPUT_JSON)


if __name__ == "__main__":
    main()
