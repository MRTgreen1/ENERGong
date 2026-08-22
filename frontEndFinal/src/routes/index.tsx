import { createFileRoute, Link } from "@tanstack/react-router";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  HeartHandshake,
  Info,
  Leaf,
  PiggyBank,
  Sun,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { PageHead } from "@/components/energy/Shell";
import { Counter, Magnetic, Reveal, TiltCard } from "@/components/energy/motion-bits";
import { EnergyChart } from "@/components/energy/EnergyChart";
import { FairAccess } from "@/components/energy/FairAccess";
import { usePrefs } from "@/components/energy/prefs";
import { useMarket } from "@/components/energy/market";
import { currency, fairnessNote, gridRate, personas } from "@/lib/energy";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EnerGong Dashboard — Local solar, shared fairly" },
      {
        name: "description",
        content:
          "Live view of local solar, household usage and tradable surplus across the Wollongong community energy network — built for renters and apartment dwellers as well as roof owners.",
      },
      { property: "og:title", content: "EnerGong Dashboard — Local solar, shared fairly" },
      {
        property: "og:description",
        content: "Track production, usage and peer-to-peer energy credits in real time.",
      },
    ],
  }),
  component: Dashboard,
});

type Metric = {
  label: string;
  value: number;
  unit: string;
  prefix?: string;
  decimals?: number;
  note: string;
  icon: typeof Sun;
  tone: string;
};

const producerMetrics: Metric[] = [
  {
    label: "Solar production",
    value: 12.4,
    unit: " kWh",
    note: "↑ 8.2% vs yesterday",
    icon: Sun,
    tone: "text-solar",
  },
  {
    label: "Energy usage",
    value: 7.1,
    unit: " kWh",
    note: "Typical for 2pm",
    icon: Zap,
    tone: "text-grid",
  },
  {
    label: "Current surplus",
    value: 5.3,
    unit: " kWh",
    note: "Available to trade",
    icon: TrendingUp,
    tone: "text-primary",
  },
  {
    label: "Energy balance",
    value: 42.8,
    unit: "",
    prefix: "$",
    decimals: 2,
    note: "+$6.20 this week",
    icon: Wallet,
    tone: "text-foreground",
  },
];

const renterMetrics: Metric[] = [
  {
    label: "Available nearby",
    value: 38.6,
    unit: " kWh",
    note: "5 peers within 3 km",
    icon: Zap,
    tone: "text-solar",
  },
  {
    label: "Energy usage",
    value: 6.2,
    unit: " kWh",
    note: "Apartment, 2 people",
    icon: Building2,
    tone: "text-grid",
  },
  {
    label: "Saved vs grid rate",
    value: 18.4,
    unit: "",
    prefix: "$",
    decimals: 2,
    note: `Grid is $${gridRate.toFixed(2)}/kWh`,
    icon: PiggyBank,
    tone: "text-primary",
  },
  {
    label: "Energy Bank cover",
    value: 12,
    unit: " kWh",
    note: "Available if you fall short",
    icon: HeartHandshake,
    tone: "text-foreground",
  },
];

function Dashboard() {
  const { prefs, hydrated } = usePrefs();
  const { transactions } = useMarket();
  const persona = personas[prefs.persona] ?? personas.alex;
  const isProducer = persona.hasSolar;
  const first = prefs.name.split(" ")[0];
  const [greeting, setGreeting] = useState("Welcome back");

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, []);

  const metrics = isProducer ? producerMetrics : renterMetrics;

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow={
          hydrated && prefs.visits > 1
            ? `${persona.role} · visit ${prefs.visits}`
            : `${persona.role} · ${persona.suburb}`
        }
        title={
          <>
            {greeting}, <span className="text-gradient-solar">{first}</span>
          </>
        }
        sub={
          isProducer
            ? "Your rooftop is out-producing your household by 5.3 kWh. Here's what the neighbourhood is doing with it."
            : "No roof, no panels, no problem. There's 38.6 kWh of local surplus for sale near you today — all of it priced below the retail grid rate."
        }
        action={
          <Magnetic>
            <Link
              to="/marketplace"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-bold text-background transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              {isProducer ? "Sell surplus" : "Buy local energy"}
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Magnetic>
        }
      />

      {!isProducer && (
        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface/70 px-4 py-3 text-xs text-muted-foreground">
            <Building2 className="size-4 shrink-0 text-primary" />
            <p className="min-w-[220px] flex-1">
              <strong className="text-foreground">{persona.housing}.</strong> {persona.blurb}
            </p>
          </div>
        </Reveal>
      )}

      {/* Bento grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metrics.map((m, i) => (
          <Reveal key={m.label} delay={i * 0.06}>
            <TiltCard className="h-full p-5">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-muted-foreground">{m.label}</span>
                <m.icon className={`size-4 ${m.tone}`} />
              </div>
              <p className="mt-6 font-display text-3xl font-extrabold tracking-tight">
                <Counter
                  value={m.value}
                  prefix={m.prefix ?? ""}
                  suffix={m.unit}
                  decimals={m.decimals ?? 1}
                />
              </p>
              <p className="mt-1 text-[11px] font-semibold text-muted-foreground">{m.note}</p>
            </TiltCard>
          </Reveal>
        ))}
      </div>

      {/* Fairness rationale — why the price band exists at all */}
      <Reveal delay={0.05}>
        <div className="mt-4 flex flex-wrap items-start gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-4 text-xs">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="min-w-[240px] flex-1 text-foreground/80">
            <strong className="text-foreground">Why prices are capped.</strong> {fairnessNote}{" "}
            Modelled on existing feed-in tariff and peer-to-peer rebate schemes, so it can sit on
            top of today's retail contracts.
          </p>
        </div>
      </Reveal>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <TiltCard className="h-full p-6" intensity={3}>
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {isProducer ? "Energy today" : "Local supply vs. your use"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isProducer
                    ? "Production against household use, hour by hour"
                    : "Neighbourhood solar output against your apartment's demand"}
                </p>
              </div>
              <Link to="/energy" className="text-xs font-bold text-primary hover:underline">
                View details →
              </Link>
            </div>
            <EnergyChart />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  {isProducer ? "Available to trade" : "Available to buy near you"}
                </p>
                <p className="font-display text-2xl font-extrabold">
                  {isProducer ? "5.3 kWh surplus" : "38.6 kWh from 5 peers"}
                </p>
              </div>
              <Magnetic>
                <Link
                  to="/marketplace"
                  className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
                >
                  {isProducer ? "List it now" : "Browse listings"}
                </Link>
              </Magnetic>
            </div>
          </TiltCard>
        </Reveal>

        <div className="grid gap-4">
          {/* Energy Bank — surfaced, not buried in the sidebar */}
          <Reveal delay={0.08}>
            <TiltCard className="relative overflow-hidden p-6">
              <div className="absolute -right-12 -top-12 size-40 rounded-full bg-[image:var(--gradient-solar)] opacity-25 blur-2xl animate-float-slow" />
              <HeartHandshake className="size-5 text-primary" />
              <h2 className="mt-3 text-lg font-bold">
                {isProducer ? "Donate to the Energy Bank" : "Can't afford peer energy this week?"}
              </h2>
              <p className="mt-2 text-xs text-muted-foreground">
                {isProducer
                  ? "Pledge a slice of your surplus to households with no roof access and no room in the budget. 84.5 kWh is in the pool today."
                  : "The Energy Bank covers you when peer supply is gone or the budget is tight — donated credits from local rooftops, no paperwork, reviewed by an NGO partner."}
              </p>
              <div className="mt-4 flex items-center gap-3 text-xs">
                <div>
                  <p className="font-display text-xl font-extrabold">
                    <Counter value={84.5} decimals={1} suffix=" kWh" />
                  </p>
                  <p className="text-[11px] text-muted-foreground">in the pool</p>
                </div>
                <div>
                  <p className="font-display text-xl font-extrabold">
                    <Counter value={31} decimals={0} />
                  </p>
                  <p className="text-[11px] text-muted-foreground">households helped</p>
                </div>
              </div>
              <Magnetic>
                <Link
                  to="/bank"
                  className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
                >
                  {isProducer ? "Donate surplus" : "Get support"}
                </Link>
              </Magnetic>
            </TiltCard>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="surface-card p-6">
              <Leaf className="size-5 text-primary" />
              <h2 className="mt-4 text-lg font-bold">Community impact</h2>
              <p className="mt-1 text-xs text-muted-foreground">Wollongong network, today</p>
              <dl className="mt-5 divide-y divide-border">
                {[
                  ["Energy traded locally", "892 kWh"],
                  ["Households participating", "247"],
                  ["CO₂ avoided", "611 kg"],
                ].map(([label, v]) => (
                  <div
                    key={label}
                    className="flex items-baseline justify-between py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-display text-lg font-extrabold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="surface-card p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">Recent activity</h2>
                <Link to="/transactions" className="text-xs font-bold text-primary hover:underline">
                  See all
                </Link>
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 3).map((t, i) => (
                  <div
                    key={t.id ?? `${t.type}-${t.date}-${i}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted"
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                        t.total >= 0 ? "bg-primary/12 text-primary" : "bg-solar/15 text-solar"
                      }`}
                    >
                      {t.total >= 0 ? "↗" : "↙"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">
                        {t.type === "BUY" ? "Bought" : "Sold"} {t.kwh} kWh · {t.peer}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{t.date}</p>
                    </div>
                    <strong
                      className={`text-xs ${t.total >= 0 ? "text-primary" : "text-muted-foreground"}`}
                    >
                      {currency(t.total)}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal delay={0.08}>
        <div className="surface-card mt-4 p-6">
          <FairAccess focus={prefs.postcode} />
        </div>
      </Reveal>
    </div>
  );
}
