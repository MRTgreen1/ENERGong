import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { MapPin } from "lucide-react"

import { CommunityService } from "@/client"
import { Reveal } from "@/components/Common/motion"
import { suburbForPostcode } from "@/lib/postcodeSuburbs"

function getPostcodesQueryOptions() {
  return {
    queryFn: () => CommunityService.listPostcodes(),
    queryKey: ["postcode-energy-stats-all"],
  }
}

/**
 * Real per-postcode comparison for the imported 2021/22 Wollongong council
 * dataset — domestic/commercial/industrial mix and demand intensity
 * (MWh per customer), the same metric useLocalContextLabel already uses for
 * "high/low local demand". No fabricated hardship or solar-uptake scores —
 * this is council-reported historical consumption, not live metering.
 */
export function SuburbEquity() {
  const { data: postcodes } = useSuspenseQuery(getPostcodesQueryOptions())

  // domestic/commercial/industrial_share come back as raw 0–1 ratios
  // (Decimal division server-side) — convert to whole percentages once,
  // up front, so every consumer below just formats a plain number.
  const rows = [...postcodes]
    .map((r) => ({
      ...r,
      domesticPct: Number(r.domestic_share) * 100,
      commercialPct: Number(r.commercial_share) * 100,
      industrialPct: Number(r.industrial_share) * 100,
    }))
    .sort((a, b) => Number(b.mwh_per_customer) - Number(a.mwh_per_customer))
  const maxIntensity = Math.max(
    ...rows.map((r) => Number(r.mwh_per_customer)),
    0.001,
  )

  return (
    <div>
      <div className="flex items-center gap-2">
        <MapPin className="size-4 text-primary" />
        <h3 className="text-lg font-bold">Suburb energy profile</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {rows[0]?.period ?? "2021/22"} community electricity data by postcode —
        aggregate council figures, not live smart-meter readings. Sorted by MWh
        consumed per customer, the same demand-intensity measure used elsewhere
        in EnerGong.
      </p>

      <Reveal className="mt-4 space-y-1.5">
        {rows.map((r) => {
          const suburb = suburbForPostcode(r.postcode)
          const intensity = Number(r.mwh_per_customer)
          return (
            <div
              key={r.postcode}
              className="rounded-xl p-2.5 transition-colors hover:bg-muted"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-bold">
                  {suburb ?? "Wollongong area"}{" "}
                  <span className="text-muted-foreground">· {r.postcode}</span>
                </span>
                <span className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground">
                  {Number(r.total_customers).toLocaleString()} customers
                  <span className="rounded-full bg-primary/12 px-2 py-0.5 text-primary">
                    {intensity.toFixed(1)} MWh / customer
                  </span>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-[64px_1fr_40px] items-center gap-2">
                <span className="text-[10px] text-muted-foreground">
                  Demand intensity
                </span>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="block h-full rounded-full bg-[image:var(--gradient-solar)]"
                    style={{ width: `${(intensity / maxIntensity) * 100}%` }}
                  />
                </div>
                <span className="text-right text-[10px] font-bold">
                  {intensity.toFixed(1)}
                </span>
              </div>
              <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${r.domesticPct}%` }}
                  title={`Domestic ${r.domesticPct.toFixed(0)}%`}
                />
                <div
                  className="h-full bg-grid"
                  style={{ width: `${r.commercialPct}%` }}
                  title={`Commercial ${r.commercialPct.toFixed(0)}%`}
                />
                <div
                  className="h-full bg-solar"
                  style={{ width: `${r.industrialPct}%` }}
                  title={`Industrial ${r.industrialPct.toFixed(0)}%`}
                />
              </div>
              <div className="mt-1 flex gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <i className="size-1.5 rounded-full bg-primary" />
                  Domestic {r.domesticPct.toFixed(0)}%
                </span>
                <span className="flex items-center gap-1">
                  <i className="size-1.5 rounded-full bg-grid" />
                  Commercial {r.commercialPct.toFixed(0)}%
                </span>
                <span className="flex items-center gap-1">
                  <i className="size-1.5 rounded-full bg-solar" />
                  Industrial {r.industrialPct.toFixed(0)}%
                </span>
              </div>
            </div>
          )
        })}
      </Reveal>

      <p className="mt-5 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground">
        Figures come directly from the imported council dataset — no scoring or
        weighting is applied.{" "}
        <Link
          to="/marketplace"
          className="font-bold text-primary hover:underline"
        >
          Open the marketplace →
        </Link>
      </p>
    </div>
  )
}
