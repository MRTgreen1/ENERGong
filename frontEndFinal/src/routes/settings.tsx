import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHead } from "@/components/energy/Shell";
import { Reveal } from "@/components/energy/motion-bits";
import { usePrefs } from "@/components/energy/prefs";
import { useTheme } from "@/components/energy/theme";
import {
  BANK_STORAGE_KEY,
  MARKET_STORAGE_KEY,
  STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
  equityRows,
  personas,
} from "@/lib/energy";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — EnerGong" },
      {
        name: "description",
        content:
          "Tune your trading preferences: postcode, price ceiling, auto-trading of surplus and appearance.",
      },
      { property: "og:title", content: "Settings — EnerGong" },
      {
        property: "og:description",
        content: "Personalise how EnerGong trades your solar surplus.",
      },
    ],
  }),
  component: SettingsPage,
});

function Toggle({
  on,
  onChange,
  label,
  desc,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc: string;
}) {
  return (
    <div className="flex items-center justify-between gap-6 border-t border-border py-4 first:border-0">
      <div>
        <p className="text-sm font-bold">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <button
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          on ? "bg-primary" : "bg-muted"
        }`}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 32 }}
          className="absolute top-1 size-5 rounded-full bg-surface shadow"
          style={{ left: on ? 26 : 4 }}
        />
      </button>
    </div>
  );
}

function SettingsPage() {
  const { prefs, setPrefs } = usePrefs();
  const { theme, toggle } = useTheme();
  const hasSolar = personas[prefs.persona]?.hasSolar ?? true;

  return (
    <div className="mx-auto max-w-[820px]">
      <PageHead
        eyebrow="Preferences"
        title={
          <>
            Make it <span className="text-gradient-solar">yours</span>
          </>
        }
        sub="These settings are remembered on this device and immediately reshape your marketplace."
      />

      <div className="grid gap-4">
        <Reveal>
          <div className="surface-card p-6">
            <h2 className="text-lg font-bold">Household</h2>
            <p className="mb-4 text-xs text-muted-foreground">Used to rank nearby energy first.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-xs font-bold">Display name</span>
                <input
                  value={prefs.name}
                  onChange={(e) => setPrefs({ name: e.target.value })}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:shadow-[var(--shadow-glow)]"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold">Postcode</span>
                <select
                  value={prefs.postcode}
                  onChange={(e) => setPrefs({ postcode: e.target.value })}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none"
                >
                  {equityRows.map((r) => (
                    <option key={r.postcode} value={r.postcode}>
                      {r.postcode} — {r.suburb}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.06}>
          <div className="surface-card p-6">
            <h2 className="text-lg font-bold">Trading</h2>
            <p className="mb-2 text-xs text-muted-foreground">
              Your price ceiling filters the marketplace instantly.
            </p>
            {hasSolar ? (
              <Toggle
                on={prefs.autoTrade}
                onChange={(v) => {
                  setPrefs({ autoTrade: v });
                  toast.success(v ? "Auto-trading surplus enabled" : "Auto-trading paused");
                }}
                label="Auto-trade my surplus"
                desc="List unused solar automatically at the reference price."
              />
            ) : (
              <Toggle
                on={prefs.autoTrade}
                onChange={(v) => {
                  setPrefs({ autoTrade: v });
                  toast.success(v ? "Auto-buy enabled" : "Auto-buy paused");
                }}
                label="Auto-buy local surplus"
                desc="Fill your usage from the cheapest nearby seller under your ceiling."
              />
            )}
            <Toggle
              on={prefs.greenOnly}
              onChange={(v) => setPrefs({ greenOnly: v })}
              label="Respect my price ceiling"
              desc="Hide listings priced above your maximum."
            />
            <div className="border-t border-border py-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">Maximum price</p>
                <span className="font-display text-lg font-extrabold text-primary">
                  ${prefs.maxPrice.toFixed(2)} / kWh
                </span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.12}
                step={0.01}
                value={prefs.maxPrice}
                onChange={(e) => setPrefs({ maxPrice: Number(e.target.value) })}
                className="mt-3 w-full accent-[var(--primary)]"
              />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="surface-card p-6">
            <h2 className="text-lg font-bold">Appearance</h2>
            <p className="mb-2 text-xs text-muted-foreground">Theme is stored on this device.</p>
            <Toggle
              on={theme === "dark"}
              onChange={() => toggle({ x: window.innerWidth - 80, y: 80 })}
              label="Dark mode"
              desc="Deep forest palette with ambient solar glow."
            />
          </div>
        </Reveal>

        <Reveal delay={0.18}>
          <div className="surface-card p-6">
            <h2 className="text-lg font-bold">Demo</h2>
            <p className="mb-4 text-xs text-muted-foreground">
              Clears every trade, listing and preference stored on this device and reloads with a
              clean seed — useful between run-throughs.
            </p>
            <button
              onClick={() => {
                try {
                  localStorage.removeItem(STORAGE_KEY);
                  localStorage.removeItem(MARKET_STORAGE_KEY);
                  localStorage.removeItem(TRANSACTIONS_STORAGE_KEY);
                  localStorage.removeItem(BANK_STORAGE_KEY);
                } catch {
                  /* ignore */
                }
                toast.success("Demo data reset — reloading");
                setTimeout(() => window.location.assign("/"), 500);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-bold text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
            >
              <RotateCcw className="size-4" /> Reset demo data
            </button>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
