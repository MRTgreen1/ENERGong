// Display-only labels for the Illawarra postcodes in the imported 2021/22
// community energy dataset (app/seed/postcode_energy_stats.json). Primary
// suburb per postcode, not an exhaustive list of every suburb sharing that
// code. 2520 and 2521 are administrative-only postcodes (PO boxes etc.)
// with no single residential suburb, so they're omitted here deliberately.
export const POSTCODE_SUBURBS: Record<string, string> = {
  "2500": "Wollongong",
  "2502": "Warrawong",
  "2505": "Port Kembla",
  "2506": "Berkeley",
  "2508": "Helensburgh",
  "2515": "Thirroul",
  "2516": "Bulli",
  "2517": "Woonona",
  "2518": "Corrimal",
  "2519": "Fairy Meadow",
  "2522": "University of Wollongong",
  "2525": "Figtree",
  "2526": "Unanderra",
  "2527": "Albion Park",
  "2528": "Warilla",
  "2529": "Shell Cove",
  "2530": "Dapto",
}

export function suburbForPostcode(postcode: string): string | undefined {
  return POSTCODE_SUBURBS[postcode]
}
