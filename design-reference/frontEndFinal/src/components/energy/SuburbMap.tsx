import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { equityRows, hardshipScore, type EquityRow, type GridConstraint } from "@/lib/energy";

type Layer = "solar" | "grid" | "hardship";

const layers: { id: Layer; label: string; help: string }[] = [
  { id: "solar", label: "Solar uptake", help: "% of dwellings with rooftop solar" },
  { id: "grid", label: "Grid headroom", help: "% of local feeder export capacity still free" },
  { id: "hardship", label: "Hardship", help: "Energy hardship indicator" },
];

const constraintTone: Record<GridConstraint, string> = {
  Open: "var(--primary)",
  Moderate: "var(--solar)",
  Congested: "var(--destructive)",
};

/** Value 0-100 driving both radius and color intensity for the active layer. */
function valueFor(r: EquityRow, layer: Layer): number {
  if (layer === "solar") return r.solarUptake;
  if (layer === "grid") return r.exportHeadroom;
  return hardshipScore[r.hardship];
}

function colorFor(r: EquityRow, layer: Layer): string {
  if (layer === "grid") return constraintTone[r.gridConstraint];
  if (layer === "hardship") {
    return hardshipScore[r.hardship] >= 65
      ? "var(--destructive)"
      : hardshipScore[r.hardship] >= 40
        ? "var(--solar)"
        : "var(--primary)";
  }
  return "var(--primary)";
}

function captionFor(r: EquityRow, layer: Layer): string {
  const base =
    layer === "solar"
      ? `${r.solarUptake}% of homes have rooftop solar`
      : layer === "grid"
        ? `${r.exportHeadroom}% export headroom · ${r.gridConstraint}`
        : `${r.hardship} hardship · ${r.renterShare}% renting`;
  return r.realPrecedent ? `${base} · real Endeavour Energy battery here` : base;
}

/**
 * Illustrative map of the seven tracked postcodes, positioned roughly to real
 * relative geography along the Illawarra coast (not GIS-accurate). Switching
 * the layer re-colors and re-sizes nodes so a single view answers "uptake",
 * "grid constraints" or "hardship" — the three dimensions the brief asks a
 * fair-access dashboard to show side by side. Warrawong and Dapto are flagged
 * as real Endeavour Energy community-battery deployments, not hypotheticals.
 */
export function SuburbMap({ focus }: { focus?: string | undefined }) {
  const [layer, setLayer] = useState<Layer>("solar");
  const active = layers.find((l) => l.id === layer)!;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full border border-border bg-surface p-1">
          {layers.map((l) => (
            <button
              key={l.id}
              onClick={() => setLayer(l.id)}
              aria-pressed={layer === l.id}
              className={`relative rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                layer === l.id
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {layer === l.id && (
                <motion.span
                  layoutId="map-layer-pill"
                  className="absolute inset-0 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative">{l.label}</span>
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">{active.help}</span>
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl border border-border bg-surface/60">
        <svg
          viewBox="0 0 100 100"
          className="h-[340px] w-full"
          role="img"
          aria-label={`Map of Wollongong suburbs by ${active.label.toLowerCase()}`}
        >
          <defs>
            <linearGradient id="ocean" x1="1" x2="0" y1="0" y2="0">
              <stop offset="0" stopColor="var(--grid)" stopOpacity="0.22" />
              <stop offset="1" stopColor="var(--grid)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Coastline: land to the west, ocean to the east */}
          <path d="M100,0 L72,0 Q58,22 66,44 Q74,64 58,100 L100,100 Z" fill="url(#ocean)" />
          <path
            d="M72,0 Q58,22 66,44 Q74,64 58,100"
            fill="none"
            stroke="var(--grid)"
            strokeOpacity="0.35"
            strokeWidth="0.6"
            strokeDasharray="1.5 1.5"
          />

          {equityRows.map((r, i) => {
            const v = valueFor(r, layer);
            const radius = 2.6 + (v / 100) * 4.2;
            const color = colorFor(r, layer);
            const isFocus = focus === r.postcode;
            return (
              <g key={r.postcode} transform={`translate(${r.map.x} ${r.map.y})`}>
                <motion.circle
                  r={radius}
                  fill={color}
                  fillOpacity={0.22}
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.circle
                  r={1.7}
                  fill={color}
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.1 + i * 0.06 }}
                />
                {r.realPrecedent && (
                  <motion.circle
                    r={radius + 2.2}
                    fill="none"
                    stroke={color}
                    strokeWidth="0.5"
                    strokeDasharray="1.2 1.2"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 0.7 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.2 + i * 0.06 }}
                  />
                )}
                {isFocus && (
                  <circle
                    r={radius + 1.4}
                    fill="none"
                    stroke={color}
                    strokeWidth="0.4"
                    className="animate-energy-pulse"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Labels laid out in HTML over the SVG so text stays crisp and links stay keyboard-reachable */}
        <div className="pointer-events-none absolute inset-0">
          {equityRows.map((r) => (
            <Link
              key={r.postcode}
              to="/marketplace"
              search={{ postcode: r.postcode }}
              className="group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-lg p-1 outline-none"
              style={{ left: `${r.map.x}%`, top: `${r.map.y}%` }}
              aria-label={`${r.suburb}, ${captionFor(r, layer)} — view marketplace listings`}
            >
              <span className="flex items-center gap-1 rounded-full border border-border bg-surface/95 px-2 py-1 text-[10px] font-bold shadow-[var(--shadow-soft)] transition-transform group-hover:scale-105 group-focus-visible:scale-105">
                {r.suburb}
                {r.realPrecedent && <i className="size-1.5 rounded-full bg-primary" aria-hidden />}
              </span>
              <span className="mt-1 block rounded-full bg-surface/95 px-2 py-0.5 text-center text-[9px] text-muted-foreground opacity-0 shadow-[var(--shadow-soft)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {captionFor(r, layer)}
              </span>
            </Link>
          ))}
        </div>

        <div className="pointer-events-none absolute bottom-2 right-3 flex items-center gap-1.5 text-[9px] text-muted-foreground">
          <i className="size-1.5 rounded-full bg-primary" aria-hidden />
          Real battery deployment · illustrative layout
        </div>
      </div>
    </div>
  );
}
