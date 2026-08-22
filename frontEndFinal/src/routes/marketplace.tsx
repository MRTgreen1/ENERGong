import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  Battery,
  Building2,
  Check,
  Home,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHead } from "@/components/energy/Shell";
import { Magnetic, Reveal, TiltCard } from "@/components/energy/motion-bits";
import { Modal } from "@/components/energy/dialog";
import { usePrefs } from "@/components/energy/prefs";
import { useMarket, type MarketListing } from "@/components/energy/market";
import {
  equityRows,
  fairnessNote,
  gridRate,
  personas,
  priceBand,
  regulatoryNote,
  type Listing,
} from "@/lib/energy";

export const Route = createFileRoute("/marketplace")({
  validateSearch: (s: Record<string, unknown>): { postcode?: string } =>
    typeof s["postcode"] === "string" ? { postcode: s["postcode"] } : {},
  head: () => ({
    meta: [
      { title: "Energy Marketplace — EnerGong" },
      {
        name: "description",
        content:
          "Buy surplus solar from neighbouring homes, local businesses and community batteries across Wollongong at fair, banded prices.",
      },
      { property: "og:title", content: "Energy Marketplace — EnerGong" },
      {
        property: "og:description",
        content: "Peer-to-peer solar trading with transparent, community-set pricing.",
      },
    ],
  }),
  component: Marketplace,
});

const iconFor = (k: Listing["kind"]) =>
  k === "Battery Storage" ? Battery : k === "Commercial" ? Building2 : Home;

function Marketplace() {
  const { prefs } = usePrefs();
  const { listings, buy } = useMarket();
  const navigate = useNavigate();
  const { postcode } = Route.useSearch();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"All" | Listing["kind"]>("All");
  const [sort, setSort] = useState<"nearest" | "cheapest" | "largest">("nearest");
  const [active, setActive] = useState<MarketListing | null>(null);
  const [sellOpen, setSellOpen] = useState(false);
  const hasSolar = personas[prefs.persona]?.hasSolar ?? true;
  const focusSuburb = equityRows.find((r) => r.postcode === postcode)?.suburb;

  const rows = useMemo(() => {
    const f = listings
      .filter((l) => (kind === "All" ? true : l.kind === kind))
      .filter((l) => (postcode ? l.postcode === postcode : true))
      .filter((l) =>
        `${l.name} ${l.postcode} ${l.suburb} ${l.kind}`.toLowerCase().includes(q.toLowerCase()),
      )
      .filter((l) => (prefs.greenOnly ? l.price <= prefs.maxPrice : true));
    return [...f].sort((a, b) =>
      sort === "cheapest"
        ? a.price - b.price
        : sort === "largest"
          ? b.kwh - a.kwh
          : a.distanceKm - b.distanceKm,
    );
  }, [listings, q, kind, sort, postcode, prefs.greenOnly, prefs.maxPrice]);

  return (
    <div className="mx-auto max-w-[1180px]" id="listings">
      <PageHead
        eyebrow="Community exchange"
        title={
          <>
            Energy <span className="text-gradient-solar">Marketplace</span>
          </>
        }
        sub={`Surplus from homes, businesses and batteries near ${prefs.postcode}. Prices are capped inside the community band of $${priceBand.min.toFixed(2)}–$${priceBand.max.toFixed(2)} per kWh.`}
        action={
          <Magnetic>
            {hasSolar ? (
              <button
                onClick={() => setSellOpen(true)}
                className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
              >
                + Sell your surplus
              </button>
            ) : (
              <Link
                to="/settings"
                className="inline-block rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
              >
                Set my price ceiling
              </Link>
            )}
          </Magnetic>
        }
      />

      <Reveal>
        <div className="mb-4 flex flex-wrap items-start gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-4 text-xs">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="min-w-[240px] flex-1 text-foreground/85">
            <strong className="text-foreground">Why every price sits in a band.</strong>{" "}
            {fairnessNote}
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.03}>
        <div className="mb-4 flex flex-wrap items-start gap-3 rounded-2xl border border-border bg-surface/70 p-4 text-xs">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="min-w-[240px] flex-1 text-muted-foreground">
            <strong className="text-foreground">How this is legal to run.</strong> {regulatoryNote}{" "}
            <Link to="/council" className="font-bold text-primary hover:underline">
              Read the full council briefing →
            </Link>
          </p>
        </div>
      </Reveal>

      {postcode && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs">
          <span className="font-bold">
            Filtered to {focusSuburb ?? "postcode"} · {postcode}
          </span>
          <span className="text-muted-foreground">
            {rows.length} listing{rows.length === 1 ? "" : "s"} in this postcode
          </span>
          <button
            onClick={() => navigate({ to: "/marketplace", search: {} })}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-bold"
          >
            <X className="size-3" /> Clear filter
          </button>
        </div>
      )}

      <Reveal>
        <div className="mb-5 flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search listings"
              placeholder="Search peers, suburbs or postcodes"
              className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm outline-none transition-shadow focus:shadow-[var(--shadow-glow)]"
            />
          </div>
          <div className="flex w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1 sm:w-auto">
            {(["All", "Residential", "Commercial", "Battery Storage"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`relative shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  kind === k
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {kind === k && (
                  <motion.span
                    layoutId="kind-pill"
                    className="absolute inset-0 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative">{k === "Battery Storage" ? "Battery" : k}</span>
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort listings"
            className="rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-bold outline-none"
          >
            <option value="nearest">Sort: Nearest</option>
            <option value="cheapest">Sort: Cheapest</option>
            <option value="largest">Sort: Most energy</option>
          </select>
        </div>
      </Reveal>

      <motion.div layout className="grid gap-3">
        <AnimatePresence mode="popLayout">
          {rows.map((l, i) => {
            const Icon = iconFor(l.kind);
            return (
              <motion.article
                layout
                key={l.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <TiltCard
                  className="p-5"
                  innerClassName="grid grid-cols-1 items-center gap-5 md:grid-cols-[1.3fr_1fr_auto]"
                  intensity={3}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl bg-primary/12 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <h3 className="font-bold">
                        {l.name}
                        {l.mine && (
                          <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[9px] font-bold text-primary">
                            YOUR LISTING
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {l.kind} · {l.postcode} {l.suburb}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-primary">
                        <i className="size-1.5 rounded-full bg-primary animate-energy-pulse" />
                        {l.distanceKm} km away
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-8">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                        Available
                      </span>
                      <strong className="font-display text-lg">{l.kwh.toFixed(1)} kWh</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                        Price
                      </span>
                      <strong className="font-display text-lg text-primary">
                        ${l.price.toFixed(2)}
                        <small className="text-xs font-semibold text-muted-foreground"> /kWh</small>
                      </strong>
                    </div>
                  </div>
                  <div className="text-left md:text-right">
                    <span className="mb-2 flex items-center gap-1 text-[10px] text-grid md:justify-end">
                      <Sparkles className="size-3" /> {l.impact}
                    </span>
                    <Magnetic>
                      <button
                        onClick={() => setActive(l)}
                        disabled={l.mine}
                        className="rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background transition-transform hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {l.mine ? "Listed by you" : "Buy energy"}
                      </button>
                    </Magnetic>
                  </div>
                </TiltCard>
              </motion.article>
            );
          })}
        </AnimatePresence>
        {rows.length === 0 && (
          <div className="surface-card p-12 text-center">
            <p className="font-display text-xl font-extrabold">Nothing available here right now</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              {postcode
                ? `No surplus is listed in ${postcode} at this moment — underserved postcodes often look exactly like this.`
                : "No local surplus matches those filters. Widen the price ceiling in Settings, or check back after midday."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {postcode && (
                <button
                  onClick={() => navigate({ to: "/marketplace", search: {} })}
                  className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
                >
                  Show all postcodes
                </button>
              )}
              <Link
                to="/bank"
                className="rounded-full border border-border px-5 py-2.5 text-sm font-bold"
              >
                Ask the Energy Bank
              </Link>
            </div>
          </div>
        )}
      </motion.div>

      <BuyDialog
        listing={active}
        onClose={() => setActive(null)}
        onConfirm={(kwh) => (active ? buy(active.id, kwh) : Promise.resolve())}
      />
      <SellDialog open={sellOpen} onClose={() => setSellOpen(false)} />
    </div>
  );
}

function BuyDialog({
  listing,
  onClose,
  onConfirm,
}: {
  listing: MarketListing | null;
  onClose: () => void;
  onConfirm: (kwh: number) => Promise<void>;
}) {
  const [amount, setAmount] = useState(3);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fee = 0.05;
  const total = listing ? amount * listing.price + fee : 0;
  const gridCost = amount * gridRate;
  const saved = gridCost - total;

  useEffect(() => {
    if (listing) {
      setAmount(Math.min(3, listing.kwh));
      setDone(false);
      setSubmitting(false);
    }
  }, [listing]);

  return (
    <Modal open={!!listing} onClose={onClose} label="Buy local energy">
      {listing && (
        <>
          {done ? (
            <div className="py-6 text-center">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 14 }}
                className="mx-auto grid size-16 place-items-center rounded-full bg-primary/15 text-primary"
              >
                <Check className="size-8" />
              </motion.span>
              <h2 className="mt-5 font-display text-2xl font-extrabold">Trade completed</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {amount.toFixed(1)} kWh secured from {listing.name}. That listing now has{" "}
                {Math.max(0, listing.kwh - amount).toFixed(1)} kWh left. Electricity keeps flowing
                through the existing grid — the credits move to you.
              </p>
              <div className="mt-4 rounded-xl bg-muted p-3 font-mono text-xs">
                Trade ID: GS-{Math.floor(10000 + Math.random() * 89999)}
              </div>
              <button
                onClick={() => {
                  setDone(false);
                  onClose();
                }}
                className="mt-5 w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Buy from a neighbour
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold">Buy local energy</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {listing.name} · {listing.kind} · {listing.postcode}
              </p>

              <label htmlFor="buy-amount" className="mt-6 block text-xs font-bold">
                Amount
              </label>
              <input
                id="buy-amount"
                type="range"
                min={0.5}
                max={listing.kwh}
                step={0.5}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="mt-3 w-full accent-[var(--primary)]"
              />
              <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                <span>0.5 kWh</span>
                <motion.strong
                  key={amount}
                  initial={{ scale: 1.2, color: "var(--primary)" }}
                  animate={{ scale: 1 }}
                  className="font-display text-lg text-foreground"
                >
                  {amount.toFixed(1)} kWh
                </motion.strong>
                <span>{listing.kwh.toFixed(1)} kWh</span>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl bg-muted p-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Energy</span>
                  <span>
                    {amount.toFixed(1)} kWh × ${listing.price.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Network fee</span>
                  <span>${fee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-bold">
                  <span>Total</span>
                  <span className="font-display text-lg">${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-primary">
                  <span>Same energy on the retail grid</span>
                  <span>
                    ${gridCost.toFixed(2)} · you save ${saved.toFixed(2)}
                  </span>
                </div>
              </div>

              <p className="mt-3 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground">
                Price capped inside the community band of ${priceBand.min.toFixed(2)}–$
                {priceBand.max.toFixed(2)} /kWh so trades stay affordable when supply is tight.
                Prototype: this records a notional energy-credit transaction — physical electricity
                still flows through the existing grid.
              </p>

              <div className="mt-5 flex gap-2">
                <button
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 rounded-full border border-border py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setSubmitting(true);
                    await onConfirm(amount);
                    setSubmitting(false);
                    setDone(true);
                    toast.success(`${amount.toFixed(1)} kWh purchased from ${listing.name}`);
                  }}
                  disabled={submitting}
                  className="flex-[1.4] rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)] disabled:cursor-wait disabled:opacity-70"
                >
                  {submitting ? "Confirming…" : "Confirm purchase"}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

/** Producer side of the market — the fairness cap is enforced here, visibly. */
function SellDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { prefs } = usePrefs();
  const { addListing } = useMarket();
  const persona = personas[prefs.persona] ?? personas.alex;
  const [kwh, setKwh] = useState("5.3");
  const [price, setPrice] = useState(priceBand.reference.toFixed(2));
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setKwh("5.3");
      setPrice(priceBand.reference.toFixed(2));
      setDone(false);
      setSubmitting(false);
    }
  }, [open]);

  const kwhNum = Number(kwh);
  const priceNum = Number(price);
  const kwhError =
    !kwh || Number.isNaN(kwhNum) || kwhNum <= 0
      ? "Enter how much surplus you want to list."
      : kwhNum > 20
        ? "A single listing is capped at 20 kWh in the prototype."
        : null;
  const priceError =
    !price || Number.isNaN(priceNum)
      ? "Enter a price per kWh."
      : priceNum < priceBand.min
        ? `Below the floor. The community floor is $${priceBand.min.toFixed(2)} /kWh so sellers always beat the feed-in tariff.`
        : priceNum > priceBand.max
          ? `Above the cap. Listings are rejected above $${priceBand.max.toFixed(2)} /kWh so buyers can't be priced out when supply is tight.`
          : null;
  const valid = !kwhError && !priceError;
  const bandPos = Math.min(
    100,
    Math.max(0, ((priceNum - priceBand.min) / (priceBand.max - priceBand.min)) * 100),
  );

  return (
    <Modal open={open} onClose={onClose} label="List your surplus energy">
      {done ? (
        <div className="py-6 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/15 text-primary">
            <Check className="size-8" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-extrabold">Listing is live</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {kwhNum.toFixed(1)} kWh at ${priceNum.toFixed(2)} /kWh, visible to buyers in{" "}
            {persona.postcode}. You can cancel it any time from My Energy.
          </p>
          <button
            onClick={onClose}
            className="mt-5 w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
            Sell to your neighbours
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">List your surplus</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {persona.housing} · {persona.postcode} {persona.suburb}
          </p>

          <label htmlFor="sell-kwh" className="mt-6 block text-xs font-bold">
            How much surplus (kWh)
          </label>
          <input
            id="sell-kwh"
            type="number"
            inputMode="decimal"
            min={0.5}
            step={0.1}
            value={kwh}
            onChange={(e) => setKwh(e.target.value)}
            aria-invalid={!!kwhError}
            className={`mt-2 w-full rounded-xl border bg-surface px-4 py-3 text-sm outline-none ${
              kwhError ? "border-destructive" : "border-border focus:border-primary"
            }`}
          />
          {kwhError && (
            <p className="mt-1.5 text-[11px] font-semibold text-destructive">{kwhError}</p>
          )}

          <label htmlFor="sell-price" className="mt-5 block text-xs font-bold">
            Your price ($ per kWh)
          </label>
          <input
            id="sell-price"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.01}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-invalid={!!priceError}
            aria-describedby="sell-band"
            className={`mt-2 w-full rounded-xl border bg-surface px-4 py-3 text-sm outline-none ${
              priceError ? "border-destructive" : "border-border focus:border-primary"
            }`}
          />

          <div id="sell-band" className="mt-3">
            <div className="relative h-2 rounded-full bg-muted">
              <div className="absolute inset-y-0 left-0 right-0 rounded-full bg-primary/25" />
              {!priceError && (
                <motion.i
                  layout
                  className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[var(--shadow-glow)]"
                  style={{ left: `${bandPos}%` }}
                />
              )}
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-bold text-muted-foreground">
              <span>Floor ${priceBand.min.toFixed(2)}</span>
              <span>Reference ${priceBand.reference.toFixed(2)}</span>
              <span>Cap ${priceBand.max.toFixed(2)}</span>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {priceError ? (
              <motion.p
                key="err"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-[11px] font-semibold text-destructive"
              >
                Listing rejected — {priceError}
              </motion.p>
            ) : (
              <motion.div
                key="ok"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground"
              >
                Inside the band. At ${priceNum.toFixed(2)} /kWh you'd earn{" "}
                <strong className="text-foreground">${(kwhNum * priceNum || 0).toFixed(2)}</strong>{" "}
                if it all sells — versus ${(kwhNum * priceBand.reference || 0).toFixed(2)} exporting
                to the grid at the feed-in reference rate.
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-5 flex gap-2">
            <button
              onClick={onClose}
              disabled={submitting}
              className="flex-1 rounded-full border border-border py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              disabled={!valid || submitting}
              onClick={async () => {
                setSubmitting(true);
                await addListing({
                  kwh: Number(kwhNum.toFixed(1)),
                  price: Number(priceNum.toFixed(2)),
                  postcode: persona.postcode,
                  suburb: persona.suburb,
                  name: `${persona.name.split(" ")[0]}'s rooftop`,
                });
                setSubmitting(false);
                setDone(true);
                toast.success(`${kwhNum.toFixed(1)} kWh listed at $${priceNum.toFixed(2)}/kWh`);
              }}
              className="flex-[1.4] rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {submitting ? "Listing…" : "List energy"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
