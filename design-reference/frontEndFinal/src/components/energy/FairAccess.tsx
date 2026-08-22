import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowRight, Landmark, MapPin } from "lucide-react";
import { equityRows, type GridConstraint } from "@/lib/energy";
import { useMarket } from "./market";
import { SuburbMap } from "./SuburbMap";

const hardshipTone: Record<string, string> = {
  High: "bg-solar/20 text-solar",
  Elevated: "bg-solar/12 text-solar",
  Moderate: "bg-muted text-muted-foreground",
  Low: "bg-primary/12 text-primary",
};

const constraintTone: Record<GridConstraint, string> = {
  Congested: "bg-destructive/12 text-destructive",
  Moderate: "bg-solar/12 text-solar",
  Open: "bg-primary/12 text-primary",
};

/**
 * Suburb-level fair-access view: where rooftop solar is scarce, renting is
 * common and local demand is barely met — i.e. where council should target
 * community batteries and infrastructure upgrades first. Each row links
 * straight into the marketplace filtered to that postcode.
 */
export function FairAccess({ focus }: { focus?: string }) {
  const { listings } = useMarket();

  return (
    <div>
      <div className="flex items-center gap-2">
        <MapPin className="size-4 text-primary" />
        <h2 className="text-lg font-bold">Fair access across the suburbs</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Solar uptake, local grid export headroom and hardship, side by side — the three layers
        council needs to target upgrades and subsidies at the postcodes that actually need them, not
        just the ones with the least solar.
      </p>

      <div className="mt-4">
        <SuburbMap focus={focus} />
      </div>

      <div className="mt-6 space-y-2">
        {equityRows.map((r, i) => {
          const count = listings.filter((l) => l.postcode === r.postcode).length;
          return (
            <Link
              key={r.postcode}
              to="/marketplace"
              search={{ postcode: r.postcode }}
              className={`group block rounded-xl p-2 transition-colors hover:bg-muted focus-visible:bg-muted ${
                focus === r.postcode ? "bg-muted/60" : ""
              }`}
              aria-label={`Show marketplace listings in ${r.suburb} ${r.postcode}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-bold">
                  {r.suburb} <span className="text-muted-foreground">· {r.postcode}</span>
                  {focus === r.postcode && (
                    <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[9px] font-bold text-primary">
                      YOU
                    </span>
                  )}
                  {r.realPrecedent && (
                    <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[9px] font-bold text-primary">
                      REAL BATTERY HERE
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2 text-[10px] font-bold">
                  <span className={`rounded-full px-2 py-0.5 ${hardshipTone[r.hardship]}`}>
                    {r.hardship} hardship
                  </span>
                  <span className={`rounded-full px-2 py-0.5 ${constraintTone[r.gridConstraint]}`}>
                    Grid {r.gridConstraint.toLowerCase()}
                  </span>
                  <span className="text-muted-foreground">{r.renterShare}% renting</span>
                  <span className="inline-flex items-center gap-1 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    {count} listing{count === 1 ? "" : "s"} <ArrowRight className="size-3" />
                  </span>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-[64px_1fr_40px] items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Solar uptake</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.i
                    className="block h-full rounded-full bg-[image:var(--gradient-solar)]"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${r.solarUptake}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="text-right text-[10px] font-bold">{r.solarUptake}%</span>
              </div>
              <div className="mt-1.5 grid grid-cols-[64px_1fr_40px] items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Export headroom</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.i
                    className={`block h-full rounded-full ${
                      r.gridConstraint === "Congested"
                        ? "bg-destructive"
                        : r.gridConstraint === "Moderate"
                          ? "bg-solar"
                          : "bg-primary"
                    }`}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${r.exportHeadroom}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.05 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="text-right text-[10px] font-bold">{r.exportHeadroom}%</span>
              </div>
              <div className="mt-1.5 grid grid-cols-[64px_1fr_40px] items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Demand met</span>
                <div className="flex gap-1" aria-hidden>
                  {Array.from({ length: 10 }).map((_, d) => (
                    <motion.i
                      key={d}
                      className={`h-2 flex-1 rounded-[2px] ${
                        d * 10 < r.servedBy ? "bg-primary/70" : "bg-muted"
                      }`}
                      initial={{ opacity: 0, scaleY: 0.4 }}
                      whileInView={{ opacity: 1, scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.1 + i * 0.05 + d * 0.02 }}
                    />
                  ))}
                </div>
                <span className="text-right text-[10px] font-bold">{r.servedBy}%</span>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="mt-5 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground">
        Warrawong and Dapto are real Endeavour Energy community-battery sites, not hypotheticals —
        every other figure here is indicative for the prototype. In production this would read ABS
        census tenure data and Clean Energy Regulator postcode solar installs, so council can target
        upgrades where access — not just demand — is lowest.
      </p>
      <Link
        to="/council"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
      >
        <Landmark className="size-3.5" /> Open the full council briefing view →
      </Link>
    </div>
  );
}
