import { createFileRoute } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { PageHead } from "@/components/energy/Shell";
import { Counter, Reveal, TiltCard } from "@/components/energy/motion-bits";
import { EnergyChart } from "@/components/energy/EnergyChart";
import { usePrefs } from "@/components/energy/prefs";
import { MyListings } from "@/components/energy/MyListings";
import { gridRate, personas } from "@/lib/energy";

export const Route = createFileRoute("/energy")({
  head: () => ({
    meta: [
      { title: "My Energy — EnerGong" },
      {
        name: "description",
        content:
          "A personal view of energy sourced, used and paid for — rooftop production for owners, local purchases and Energy Bank draws for renters.",
      },
      { property: "og:title", content: "My Energy — EnerGong" },
      {
        property: "og:description",
        content: "Where your electricity came from today, hour by hour.",
      },
    ],
  }),
  component: MyEnergy,
});

const ownerStats = [
  ["Solar production", 12.4, "kWh", "Rooftop, 6.6 kW array"],
  ["Household usage", 7.1, "kWh", "Peak at 5pm"],
  ["Grid imports", 1.8, "kWh", "Overnight only"],
  ["Grid exports", 2.1, "kWh", "Sold at reference price"],
] as const;

const renterStats = [
  ["Bought from peers", 6.2, "kWh", "4 sellers within 3 km"],
  ["Energy Bank drawn", 1.5, "kWh", "Approved Wed, 18 min wait"],
  ["Household usage", 7.7, "kWh", "2-bed apartment, peak at 7pm"],
  ["Avg. price paid", 0.11, "$/kWh", `Retail rate is $${gridRate.toFixed(2)}`],
] as const;

/** Scroll-driven hero: the number scales and lifts as you scroll. */
function EnergyHero({ hasSolar }: { hasSolar: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [60, -80]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1.05, 0.95]);
  const opacity = useTransform(scrollYProgress, [0, 0.25, 0.9], [0.2, 1, 0.4]);

  const pct = hasSolar ? 78 : 81;

  return (
    <div
      ref={ref}
      className="relative mb-4 overflow-hidden rounded-3xl border border-border bg-surface p-10"
    >
      <motion.div
        style={{ y, scale, opacity }}
        className="pointer-events-none absolute right-6 top-6 size-56 rounded-full bg-[image:var(--gradient-solar)] blur-2xl"
      />
      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
          {hasSolar ? "Self-sufficiency today" : "Sourced locally today"}
        </p>
        <p className="font-display text-[clamp(3.5rem,14vw,9rem)] font-extrabold leading-[0.82] tracking-tighter">
          <Counter value={pct} decimals={0} suffix="%" />
        </p>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          {hasSolar
            ? "78% of what your home used today came off your own roof. The remaining 22% came from neighbours within 3 km."
            : "81% of what your apartment used today came from rooftops within 3 km, not the grid. The rest was imported overnight at the retail rate."}
        </p>
        <div className="mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
          <motion.i
            className="block h-full rounded-full bg-[image:var(--gradient-solar)]"
            initial={{ width: 0 }}
            whileInView={{ width: `${pct}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>
    </div>
  );
}

function MyEnergy() {
  const { prefs } = usePrefs();
  const persona = personas[prefs.persona] ?? personas.alex;
  const hasSolar = persona.hasSolar;
  const stats = hasSolar ? ownerStats : renterStats;

  const ledger = hasSolar
    ? ([
        ["+", "Received from Peer #08", "Today · 2.0 kWh"],
        ["−", "Sold to Peer #12", "Yesterday · 3.0 kWh"],
        ["+", "Community Bank donation", "Wed · 1.5 kWh"],
      ] as const)
    : ([
        ["+", "Bought from Peer #12", "Today · 2.0 kWh at $0.11"],
        ["+", "Bought from Fairy Meadow Bakery", "Yesterday · 2.7 kWh at $0.11"],
        ["+", "Energy Bank approval", "Wed · 1.5 kWh, no charge"],
      ] as const);

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow={hasSolar ? "Your household" : "Your apartment"}
        title={
          <>
            My <span className="text-gradient-solar">Energy</span>
          </>
        }
        sub={
          hasSolar
            ? "Production, consumption and credits, measured every five minutes."
            : "No panels, no battery — this is where your electricity came from and what it cost."
        }
      />

      <EnergyHero hasSolar={hasSolar} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, v, unit, note], i) => (
          <Reveal key={label} delay={i * 0.06}>
            <TiltCard className="h-full p-5">
              <span className="text-xs font-semibold text-muted-foreground">{label}</span>
              <p className="mt-6 font-display text-3xl font-extrabold">
                <Counter value={v} decimals={v < 1 ? 2 : 1} suffix={` ${unit}`} />
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
            </TiltCard>
          </Reveal>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <TiltCard className="h-full p-6" intensity={3}>
            <h2 className="text-xl font-bold">
              {hasSolar ? "Production vs usage" : "Local supply vs your usage"}
            </h2>
            <p className="mb-4 text-xs text-muted-foreground">
              {hasSolar
                ? "Hover the chart to scrub the day"
                : "Rooftop output near you against your own consumption — hover to scrub the day"}
            </p>
            <EnergyChart
              supplyLabel={hasSolar ? "Solar production" : "Nearby rooftop supply"}
              usageLabel={hasSolar ? "Household usage" : "Your usage"}
            />
          </TiltCard>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="surface-card h-full p-6">
            <h2 className="text-lg font-bold">{hasSolar ? "Credit ledger" : "Energy sourced"}</h2>
            <p className="text-xs text-muted-foreground">
              {hasSolar ? "Notional balance" : "This week, from local supply"}
            </p>
            <p className="mt-4 font-display text-4xl font-extrabold text-primary">
              {hasSolar ? "3.5 kWh" : "6.2 kWh"}
            </p>
            {!hasSolar && (
              <p className="mt-1 text-xs text-muted-foreground">
                Saved ${((gridRate - 0.11) * 6.2).toFixed(2)} against the retail rate.
              </p>
            )}
            <div className="mt-6 space-y-2">
              {ledger.map(([sign, title, meta]) => (
                <div
                  key={title}
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted"
                >
                  <span
                    className={`grid size-8 place-items-center rounded-lg text-sm font-bold ${
                      sign === "+" ? "bg-primary/12 text-primary" : "bg-solar/15 text-solar"
                    }`}
                  >
                    {sign}
                  </span>
                  <div>
                    <p className="text-xs font-bold">{title}</p>
                    <p className="text-[11px] text-muted-foreground">{meta}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      {hasSolar && (
        <Reveal delay={0.05} className="mt-4">
          <MyListings />
        </Reveal>
      )}
    </div>
  );
}
