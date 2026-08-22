export type Listing = {
  id: string;
  name: string;
  kind: "Residential" | "Commercial" | "Battery Storage";
  postcode: string;
  suburb: string;
  kwh: number;
  price: number;
  impact: string;
  distanceKm: number;
};

export const listings: Listing[] = [
  {
    id: "L-12",
    name: "Peer #12",
    kind: "Residential",
    postcode: "2501",
    suburb: "Wollongong",
    kwh: 5,
    price: 0.11,
    impact: "High community impact",
    distanceKm: 0.8,
  },
  {
    id: "L-04",
    name: "Wollongong Commercial",
    kind: "Commercial",
    postcode: "2500",
    suburb: "Wollongong",
    kwh: 12,
    price: 0.1,
    impact: "Local business",
    distanceKm: 2.1,
  },
  {
    id: "L-31",
    name: "Community Battery",
    kind: "Battery Storage",
    postcode: "2512",
    suburb: "Thirroul",
    kwh: 8,
    price: 0.12,
    impact: "Community asset",
    distanceKm: 9.4,
  },
  {
    id: "L-18",
    name: "Peer #18",
    kind: "Residential",
    postcode: "2500",
    suburb: "North Wollongong",
    kwh: 3.4,
    price: 0.09,
    impact: "First-time seller",
    distanceKm: 1.4,
  },
  {
    id: "L-27",
    name: "Fairy Meadow Bakery",
    kind: "Commercial",
    postcode: "2519",
    suburb: "Fairy Meadow",
    kwh: 6.5,
    price: 0.11,
    impact: "Rooftop solar co-op",
    distanceKm: 5.2,
  },
];

export const priceBand = { min: 0.08, max: 0.12, reference: 0.1 };

export const hours = [
  "6am",
  "7am",
  "8am",
  "9am",
  "10am",
  "11am",
  "12pm",
  "1pm",
  "2pm",
  "3pm",
  "4pm",
  "5pm",
  "Now",
];

export const production = [0.2, 0.8, 1.9, 3.4, 5.2, 7.1, 8.6, 9.1, 8.2, 6.4, 4.1, 2.2, 1.1];
export const usage = [1.1, 1.4, 2.2, 2.6, 2.3, 2.0, 2.4, 2.9, 3.1, 3.4, 4.2, 5.1, 4.6];

export type Transaction = {
  id?: string;
  type: "SELL" | "BUY" | "GRID SALE";
  date: string;
  peer: string;
  kwh: number;
  price: number;
  fee: number;
  total: number;
  status: "Completed" | "Settled";
};

export const transactions: Transaction[] = [
  {
    type: "SELL",
    date: "Today, 2:14 PM",
    peer: "Peer #12",
    kwh: 5,
    price: 0.11,
    fee: 0.05,
    total: 0.6,
    status: "Completed",
  },
  {
    type: "BUY",
    date: "Today, 11:42 AM",
    peer: "Peer #08",
    kwh: 3,
    price: 0.11,
    fee: 0.05,
    total: -0.38,
    status: "Completed",
  },
  {
    type: "GRID SALE",
    date: "Yesterday, 6:20 PM",
    peer: "Endeavour Grid",
    kwh: 5,
    price: 0.1,
    fee: 0,
    total: 0.5,
    status: "Completed",
  },
  {
    type: "BUY",
    date: "Yesterday, 7:55 AM",
    peer: "Community Battery",
    kwh: 4,
    price: 0.12,
    fee: 0.05,
    total: -0.53,
    status: "Completed",
  },
  {
    type: "SELL",
    date: "Thu, 1:02 PM",
    peer: "Fairy Meadow Bakery",
    kwh: 6,
    price: 0.11,
    fee: 0.05,
    total: 0.61,
    status: "Settled",
  },
];

export type SupportRequest = {
  id: string;
  peer: string;
  postcode: string;
  kwh: number;
  purpose: string;
  urgency: "Low" | "Medium" | "High";
  submitted: string;
  status: "Pending" | "Approved" | "Rejected";
  reason?: string;
};

export const supportRequests: SupportRequest[] = [
  {
    id: "EB-1024",
    peer: "Peer #28",
    postcode: "2501",
    kwh: 8,
    purpose: "Household electricity",
    urgency: "High",
    submitted: "12 min ago",
    status: "Pending",
  },
  {
    id: "EB-1023",
    peer: "Peer #09",
    postcode: "2500",
    kwh: 4.5,
    purpose: "Essential appliances",
    urgency: "Medium",
    submitted: "1 hr ago",
    status: "Pending",
  },
  {
    id: "EB-1021",
    peer: "Peer #44",
    postcode: "2519",
    kwh: 12,
    purpose: "Heating / cooling",
    urgency: "Low",
    submitted: "Today, 8:04 AM",
    status: "Approved",
  },
];

export const currency = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;

export const STORAGE_KEY = "energong.prefs.v1";
export const MARKET_STORAGE_KEY = "energong.market.v1";
export const TRANSACTIONS_STORAGE_KEY = "energong.transactions.v1";
export const BANK_STORAGE_KEY = "energong.bank.v1";

export type Prefs = {
  name: string;
  postcode: string;
  autoTrade: boolean;
  greenOnly: boolean;
  maxPrice: number;
  visits: number;
  persona: "alex" | "priya";
  seenIntro: boolean;
};

export const defaultPrefs: Prefs = {
  name: "Alex Smith",
  postcode: "2501",
  autoTrade: true,
  greenOnly: true,
  maxPrice: 0.12,
  visits: 0,
  persona: "alex",
  seenIntro: false,
};

/* ------------------------------------------------------------------ */
/* Personas — the app must work for people WITHOUT a roof, not just    */
/* solar owners. Switching persona reshapes the whole dashboard.        */
/* ------------------------------------------------------------------ */

export type PersonaId = "alex" | "priya";

export type Persona = {
  id: PersonaId;
  name: string;
  role: string;
  housing: string;
  postcode: string;
  suburb: string;
  hasSolar: boolean;
  blurb: string;
};

export const personas: Record<PersonaId, Persona> = {
  alex: {
    id: "alex",
    name: "Alex Smith",
    role: "Solar producer",
    housing: "Freestanding house · 6.6 kW rooftop",
    postcode: "2501",
    suburb: "Wollongong",
    hasSolar: true,
    blurb: "Owns panels, exports surplus and sells locally instead of to the grid.",
  },
  priya: {
    id: "priya",
    name: "Priya Nair",
    role: "Renter · no roof access",
    housing: "2-bed apartment · no panels, no battery",
    postcode: "2500",
    suburb: "North Wollongong",
    hasSolar: false,
    blurb:
      "Can't install solar. Buys local surplus below the grid rate and leans on the Energy Bank in a bad week.",
  },
};

/** Suburb-level fair-access data — who is underserved, not just who trades. */
export type GridConstraint = "Open" | "Moderate" | "Congested";

export type EquityRow = {
  postcode: string;
  suburb: string;
  solarUptake: number; // % of dwellings with rooftop solar
  renterShare: number; // % of households renting
  hardship: "Low" | "Moderate" | "Elevated" | "High";
  servedBy: number; // % of local demand met by local peer supply
  gridConstraint: GridConstraint; // local feeder/transformer export headroom
  exportHeadroom: number; // % of local feeder export capacity still free
  constraintNote: string;
  /** Marks a suburb where a real Endeavour Energy community battery is already deployed. */
  realPrecedent?: boolean;
  /** Position on the illustrative suburb map, 0-100 on each axis. */
  map: { x: number; y: number };
};

export const equityRows: EquityRow[] = [
  {
    postcode: "2500",
    suburb: "Wollongong CBD",
    solarUptake: 9,
    renterShare: 64,
    hardship: "High",
    servedBy: 21,
    gridConstraint: "Open",
    exportHeadroom: 92,
    constraintNote:
      "So little rooftop solar that the local feeder has spare export capacity — the bottleneck here is roof access, not the grid.",
    map: { x: 53, y: 48 },
  },
  {
    postcode: "2519",
    suburb: "Fairy Meadow",
    solarUptake: 24,
    renterShare: 41,
    hardship: "Elevated",
    servedBy: 38,
    gridConstraint: "Moderate",
    exportHeadroom: 58,
    constraintNote:
      "Export headroom is thinning as uptake grows — a candidate for staged network augmentation.",
    map: { x: 50, y: 32 },
  },
  {
    postcode: "2501",
    suburb: "Figtree",
    solarUptake: 41,
    renterShare: 27,
    hardship: "Moderate",
    servedBy: 64,
    gridConstraint: "Moderate",
    exportHeadroom: 46,
    constraintNote:
      "Inland feeder shared with Figtree/West Wollongong — moderate midday congestion on sunny days.",
    map: { x: 28, y: 52 },
  },
  {
    postcode: "2508",
    suburb: "Coledale",
    solarUptake: 47,
    renterShare: 22,
    hardship: "Low",
    servedBy: 71,
    gridConstraint: "Congested",
    exportHeadroom: 18,
    constraintNote:
      "High rooftop uptake on a thin coastal feeder — dynamic export limits already throttle new solar here.",
    map: { x: 58, y: 6 },
  },
  {
    postcode: "2512",
    suburb: "Thirroul",
    solarUptake: 52,
    renterShare: 19,
    hardship: "Low",
    servedBy: 78,
    gridConstraint: "Congested",
    exportHeadroom: 14,
    constraintNote:
      "Highest uptake in the network — a community battery here would unlock exports that the grid alone can't absorb.",
    map: { x: 55, y: 16 },
  },
  {
    postcode: "2502",
    suburb: "Warrawong",
    solarUptake: 14,
    renterShare: 48,
    hardship: "Elevated",
    servedBy: 45,
    gridConstraint: "Open",
    exportHeadroom: 55,
    constraintNote:
      "Real deployment: Endeavour Energy already runs 5 community batteries here, supporting ~300 residents including renters and apartment dwellers who can't install their own panels.",
    realPrecedent: true,
    map: { x: 57, y: 64 },
  },
  {
    postcode: "2530",
    suburb: "Dapto",
    solarUptake: 33,
    renterShare: 24,
    hardship: "Moderate",
    servedBy: 58,
    gridConstraint: "Moderate",
    exportHeadroom: 40,
    constraintNote:
      "Real deployment: Endeavour Energy already runs 8 community batteries here — this platform is the allocation and pricing layer a network like this still needs.",
    realPrecedent: true,
    map: { x: 32, y: 80 },
  },
];

/** Council-facing composite priority score: hardship (40%) + unmet generation access (30%) + grid headroom lost to congestion (30%). Transparent, not a black box — every input is a field already shown on the map. */
export const hardshipScore: Record<EquityRow["hardship"], number> = {
  Low: 15,
  Moderate: 40,
  Elevated: 65,
  High: 90,
};

export type Recommendation = {
  score: number;
  tier: "Highest" | "High" | "Moderate";
  action: string;
  rationale: string;
};

export function recommendationFor(r: EquityRow): Recommendation {
  const score = Math.round(
    hardshipScore[r.hardship] * 0.4 + (100 - r.solarUptake) * 0.3 + (100 - r.exportHeadroom) * 0.3,
  );
  const tier: Recommendation["tier"] = score >= 65 ? "Highest" : score >= 40 ? "High" : "Moderate";

  if (r.gridConstraint === "Congested" && r.solarUptake >= 40) {
    return {
      score,
      tier,
      action: "Network augmentation",
      rationale: `Uptake is already high (${r.solarUptake}%) but the feeder has almost no export headroom (${r.exportHeadroom}%) — more rooftop solar can't help here without a feeder upgrade or a community battery to absorb it.`,
    };
  }
  if ((r.hardship === "High" || r.hardship === "Elevated") && r.renterShare >= 40) {
    return {
      score,
      tier,
      action: "Subsidised access program",
      rationale: `${r.renterShare}% of households rent, so rooftop ownership isn't the lever — direct subsidy or Energy Bank targeting reaches people who can't install solar even where the grid has room.`,
    };
  }
  if (r.solarUptake < 20) {
    return {
      score,
      tier,
      action: "Rooftop / community solar rollout",
      rationale: `Uptake is still low (${r.solarUptake}%) and the feeder has ${r.exportHeadroom}% headroom to absorb more — this is where new generation capacity is cheapest to add.`,
    };
  }
  return {
    score,
    tier,
    action: "Monitor",
    rationale:
      "Reasonably served relative to the rest of the network — lower priority than the suburbs above.",
  };
}

export const gridRate = 0.34; // retail grid rate $/kWh (Endeavour, indicative)

/** IPART's published NSW flat-rate solar feed-in benchmark for 2025-26 — the real floor every seller here already beats. */
export const feedInBenchmark = {
  min: 0.048,
  max: 0.073,
  source: "IPART, NSW solar feed-in tariff benchmarks 2025-26",
};

export const fairnessNote = `Prices are capped between $${priceBand.min.toFixed(2)} and $${priceBand.max.toFixed(2)} per kWh — a band set around the $${priceBand.reference.toFixed(2)} community reference rate. IPART's 2025-26 standard flat feed-in benchmark for NSW is just ${(feedInBenchmark.min * 100).toFixed(1)}–${(feedInBenchmark.max * 100).toFixed(1)}c/kWh, so even the floor here clears it; buyers always pay well under the $${gridRate.toFixed(2)} retail rate, so nobody can be priced out when supply is tight.`;

/** How this would actually clear NSW energy-market regulation — not hand-waved. */
export const regulatoryNote =
  "Reselling electricity in Australia requires AER retailer authorisation or an exemption — this platform is designed to run under the same kind of retailer-exemption pathway that existing community-battery and VPP trials already use, not as a new, unauthorised electricity retailer. It's software sitting on top of an authorised retailer's billing relationship, settling notional credits rather than routing electrons peer-to-peer.";

/** The real, local precedent this design is grounded in — not a hypothetical. */
export const precedentNote =
  "Endeavour Energy — the actual network operator for the Illawarra — already operates 13 community batteries across Dapto and Warrawong, partly funded by a $1M Australian Government grant, explicitly to help renters, apartment dwellers and households who can't afford their own solar and battery. This platform is the allocation, pricing and request layer a program like that still needs.";
