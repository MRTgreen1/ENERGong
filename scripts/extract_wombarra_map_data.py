"""One-time (rerunnable) extraction: Wombarra ZS Circuit Map v2 (data/wombarra.html)
-> checked-in, product-scoped JSON for EnerGong's Community Energy Map.

data/wombarra.html is a standalone Leaflet field-survey tool (not built by
EnerGong) covering the Wombarra zone substation area. It embeds a single
`const D = {...}` JS object with everything a network field survey collects:
HV/LV line segments, individual service drops (house connections), individual
poles, lot/building footprints, field-verification photos, switch-check notes,
and a list of specific unconnected street addresses.

Almost none of that belongs in a public product feature. This script keeps
only what is genuinely useful for EnerGong's "Community Energy Map" (shared
infrastructure context for the equity story) and discards everything
address-level or field-survey-internal:

  kept    -> zs (zone substation), hv (feeder backbone, grouped by feeder,
             OH/UG distinction dropped for a simpler line per feeder),
             dsubs (distribution substations: location + feeder + transformer
             capacity only, asset IDs dropped), com (named commercial/
             community sites)
  dropped -> svc, svci (individual house service-drop segments), poles
             (3000+ individual pole positions), lots, bld (individual
             property/building outlines), photos (field-verification photo
             filenames), checks (free-text field notes), unconn (58 specific
             street addresses flagged unconnected), ties (switch hardware
             status notes), lvi (inferred LV detail), lv (full LV network —
             street-level detail, not "major infrastructure")
  feeder  -> the 'X' feeder code (neighbouring-zone rough-in lines, not a
             named local Wombarra feeder) is dropped along with 'lv'/'lvi'.

Not part of the running application — the frontend only ever reads the
generated JSON, never this HTML file. Rerun this script (and re-commit the
JSON) if data/wombarra.html changes.

Usage: python3 scripts/extract_wombarra_map_data.py
"""

import json
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parent.parent
SOURCE_HTML = REPO_ROOT / "data" / "wombarra.html"
OUTPUT_JSON = (
    REPO_ROOT / "frontend" / "src" / "data" / "wombarraEnergyMap.json"
)

# Feeder branding straight from the source map's own legend (dark/HV shade),
# so the extracted map still reads as "the Wombarra feeders" rather than an
# arbitrary new palette. Order matches the legend's reading order.
FEEDER_META = {
    "WBC2": {"name": "WBC2 north", "color": "#c40016"},
    "WBB2": {"name": "WBB2 coast", "color": "#0c7a35"},
    "WBD2": {"name": "WBD2 heights", "color": "#d97d00"},
    "WBE2": {"name": "WBE2 Maddens", "color": "#0b57a5"},
}


def _load_source_dataset() -> dict:
    text = SOURCE_HTML.read_text(encoding="utf-8")
    marker = "const D="
    start = text.index(marker) + len(marker)
    end = text.index(";\n", start)
    return json.loads(text[start:end])


def _extract_feeders(hv: list[dict]) -> list[dict]:
    feeders = []
    for code, meta in FEEDER_META.items():
        paths = [seg["pts"] for seg in hv if seg.get("f") == code]
        if not paths:
            continue
        feeders.append(
            {
                "code": code,
                "name": meta["name"],
                "color": meta["color"],
                "paths": paths,
            }
        )
    return feeders


def _extract_substations(dsubs: list[dict]) -> list[dict]:
    return [
        {
            "lat": p["p"][0],
            "lng": p["p"][1],
            "feeder": p.get("f"),
            "capacityKva": p.get("k"),
        }
        for p in dsubs
    ]


def _extract_commercial_sites(com: list[dict]) -> list[dict]:
    return [
        {
            "lat": p["p"][0],
            "lng": p["p"][1],
            "name": p["n"],
            "category": p["k"],
            "estimatedAnnualMwh": p["mwh"],
        }
        for p in com
    ]


def main() -> None:
    data = _load_source_dataset()

    output = {
        "meta": {
            "title": "Wombarra ZS community energy model",
            "source": "Saul Griffith / Rewiring Australia — working model "
            "(volunteer field survey), tariffs from AER Consumer Data "
            "Right",
            "note": "Static reference dataset, not live grid telemetry. "
            "Extracted from a standalone field-survey map snapshot; "
            "figures (e.g. estimated annual usage) are modelled, not "
            "metered.",
            "homes": 2510,
            "calibration": "FY2023",
        },
        "zoneSubstation": {
            "lat": data["zs"][0],
            "lng": data["zs"][1],
            "name": "Wombarra Zone Substation",
        },
        "feeders": _extract_feeders(data["hv"]),
        "substations": _extract_substations(data["dsubs"]),
        "commercialSites": _extract_commercial_sites(data["com"]),
    }

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")

    logger.info(
        "Wrote %s: %d feeders, %d substations, %d commercial sites",
        OUTPUT_JSON.relative_to(REPO_ROOT),
        len(output["feeders"]),
        len(output["substations"]),
        len(output["commercialSites"]),
    )


if __name__ == "__main__":
    main()
