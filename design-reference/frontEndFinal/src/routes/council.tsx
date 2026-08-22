import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Landmark, Printer, ScrollText, ShieldCheck } from "lucide-react";
import { PageHead } from "@/components/energy/Shell";
import { Reveal, TiltCard } from "@/components/energy/motion-bits";
import { SuburbMap } from "@/components/energy/SuburbMap";
import {
  equityRows,
  precedentNote,
  recommendationFor,
  regulatoryNote,
  type Recommendation,
} from "@/lib/energy";

export const Route = createFileRoute("/council")({
  head: () => ({
    meta: [
      { title: "Council Briefing — EnerGong" },
      {
        name: "description",
        content:
          "A public-facing briefing for Wollongong City Council and network planners: solar uptake, grid export constraints and hardship by suburb, ranked into a funded upgrade priority list.",
      },
      { property: "og:title", content: "Council Briefing — EnerGong" },
      {
        property: "og:description",
        content: "Where to target infrastructure upgrades and subsidy programs, and why.",
      },
    ],
  }),
  component: CouncilView,
});

const tierTone: Record<Recommendation["tier"], string> = {
  Highest: "bg-destructive/12 text-destructive",
  High: "bg-solar/15 text-solar-foreground",
  Moderate: "bg-muted text-muted-foreground",
};

function CouncilView() {
  const ranked = equityRows
    .map((r) => ({ row: r, rec: recommendationFor(r) }))
    .sort((a, b) => b.rec.score - a.rec.score);

  return (
    <div className="mx-auto max-w-[1180px] print:max-w-full">
      <PageHead
        eyebrow="Council & network planning"
        title={
          <>
            Where to <span className="text-gradient-solar">invest next</span>
          </>
        }
        sub="A public-facing briefing, not a trading account — built for Wollongong City Council and Endeavour Energy network planners deciding where subsidies and grid upgrades land first."
        action={
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-bold transition-colors hover:border-primary hover:text-primary print:hidden"
          >
            <Printer className="size-4" /> Print / export briefing
          </button>
        }
      />

      <Reveal>
        <div className="mb-4 flex flex-wrap items-start gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-4 text-xs">
          <Landmark className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="min-w-[240px] flex-1 text-foreground/85">
            <strong className="text-foreground">Who this is for.</strong> Everything else in
            EnerGong is a household trading account — this page isn't. It's the equivalent of a
            planning brief: which suburbs are underserved, why, and what to do about each one, with
            no login or persona required.
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <TiltCard className="p-6" intensity={2}>
          <h2 className="text-xl font-bold">Fair access map</h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Same three layers as the household dashboard — solar uptake, grid export headroom,
            hardship — switch between them to see why a suburb ranks where it does below.
          </p>
          <SuburbMap />
        </TiltCard>
      </Reveal>

      <Reveal delay={0.1} className="mt-4">
        <div className="surface-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-6 py-4">
            <ScrollText className="size-4 text-primary" />
            <h2 className="text-lg font-bold">Upgrade priority ranking</h2>
            <span className="ml-auto text-[11px] text-muted-foreground">
              Score = 40% hardship + 30% unmet solar access + 30% lost export headroom
            </span>
          </div>
          <div className="divide-y divide-border">
            {ranked.map(({ row: r, rec }, i) => (
              <motion.div
                key={r.postcode}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5 }}
                className="flex flex-wrap items-start gap-4 px-6 py-4"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">
                  {i + 1}
                </span>
                <div className="min-w-[160px]">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    {r.suburb}
                    <span className="text-xs font-normal text-muted-foreground">
                      · {r.postcode}
                    </span>
                    {r.realPrecedent && (
                      <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[9px] font-bold text-primary">
                        REAL BATTERY HERE
                      </span>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] font-bold">
                    <span className={`rounded-full px-2 py-0.5 ${tierTone[rec.tier]}`}>
                      {rec.tier} priority · {rec.score}
                    </span>
                    <span className="text-muted-foreground">{rec.action}</span>
                  </p>
                </div>
                <p className="min-w-[240px] flex-1 text-xs text-muted-foreground">
                  {rec.rationale}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Reveal delay={0.06}>
          <div className="surface-card h-full p-6">
            <ShieldCheck className="size-5 text-primary" />
            <h2 className="mt-3 text-lg font-bold">Real precedent, not a hypothetical</h2>
            <p className="mt-2 text-xs text-muted-foreground">{precedentNote}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="surface-card h-full p-6">
            <Landmark className="size-5 text-primary" />
            <h2 className="mt-3 text-lg font-bold">How this clears NSW energy regulation</h2>
            <p className="mt-2 text-xs text-muted-foreground">{regulatoryNote}</p>
          </div>
        </Reveal>
      </div>

      <p className="mt-4 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground">
        Prototype data outside the two flagged real deployments is indicative. A production version
        of this briefing would pull ABS census tenure and household-stress data, Clean Energy
        Regulator postcode solar-install counts, and Endeavour Energy's published feeder
        export-capacity data directly, refreshed on a schedule council controls — not hand-entered.
      </p>
    </div>
  );
}
