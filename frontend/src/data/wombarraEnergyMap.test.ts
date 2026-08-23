import { describe, expect, it } from "vitest"

import { wombarraEnergyMap } from "@/data/wombarraEnergyMap"

describe("wombarraEnergyMap extracted data", () => {
  it("loads the zone substation, feeders, substations, and commercial sites", () => {
    expect(wombarraEnergyMap.zoneSubstation.lat).toBeCloseTo(-34.277, 1)
    expect(wombarraEnergyMap.zoneSubstation.lng).toBeCloseTo(150.947, 1)

    expect(wombarraEnergyMap.feeders.length).toBeGreaterThan(0)
    for (const feeder of wombarraEnergyMap.feeders) {
      expect(feeder.paths.length).toBeGreaterThan(0)
    }

    expect(wombarraEnergyMap.substations.length).toBeGreaterThan(0)
    expect(wombarraEnergyMap.commercialSites.length).toBeGreaterThan(0)
  })

  it("excludes address-level source data (service drops, poles, buildings, photos)", () => {
    // Only the product-scoped keys should exist on the extracted dataset —
    // the source file's household-level fields (svc, svci, poles, lots,
    // bld, photos, checks, unconn, ties) must not leak through.
    expect(Object.keys(wombarraEnergyMap).sort()).toEqual(
      [
        "commercialSites",
        "feeders",
        "meta",
        "substations",
        "zoneSubstation",
      ].sort(),
    )
  })
})
