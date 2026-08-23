import raw from "./wombarraEnergyMap.json"

/**
 * Static, product-scoped extract of data/wombarra.html (a standalone
 * field-survey map, not built by EnerGong) — see
 * scripts/extract_wombarra_map_data.py for what was kept vs. dropped and
 * why. This is reference/source map data, not live grid telemetry or
 * EnerGong platform data.
 */
export interface WombarraMeta {
  title: string
  source: string
  note: string
  homes: number
  calibration: string
}

export interface ZoneSubstation {
  lat: number
  lng: number
  name: string
}

export interface Feeder {
  code: string
  name: string
  color: string
  /** One or more disconnected line segments making up this feeder's path. */
  paths: [number, number][][]
}

export interface Substation {
  lat: number
  lng: number
  feeder: string
  capacityKva: number
}

export interface CommercialSite {
  lat: number
  lng: number
  name: string
  category: string
  estimatedAnnualMwh: number
}

export interface WombarraEnergyMapData {
  meta: WombarraMeta
  zoneSubstation: ZoneSubstation
  feeders: Feeder[]
  substations: Substation[]
  commercialSites: CommercialSite[]
}

export const wombarraEnergyMap = raw as WombarraEnergyMapData
