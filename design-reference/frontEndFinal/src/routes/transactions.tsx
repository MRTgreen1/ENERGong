import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { PageHead } from "@/components/energy/Shell";
import { Reveal } from "@/components/energy/motion-bits";
import { useMarket } from "@/components/energy/market";
import { currency } from "@/lib/energy";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Transactions — EnerGong" },
      {
        name: "description",
        content:
          "A clear, auditable record of every notional energy-credit trade you have made across the Wollongong community network.",
      },
      { property: "og:title", content: "Transactions — EnerGong" },
      {
        property: "og:description",
        content: "Every buy, sell and grid settlement in one transparent ledger.",
      },
    ],
  }),
  component: Transactions,
});

function Transactions() {
  const { transactions } = useMarket();
  const bought = transactions.filter((t) => t.total < 0).reduce((a, t) => a + t.kwh, 0);
  const sold = transactions.filter((t) => t.total >= 0).reduce((a, t) => a + t.kwh, 0);
  const value = transactions.reduce((a, t) => a + t.total, 0);

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow="Your activity"
        title={
          <>
            The <span className="text-gradient-solar">ledger</span>
          </>
        }
        sub="Every trade is recorded as a notional energy credit. Physical electricity keeps flowing through the existing grid."
      />

      <Reveal>
        <div className="surface-card p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs text-muted-foreground">
                Net value across {transactions.length} trades
              </span>
              <p className="mt-1 font-display text-3xl font-extrabold">{currency(value)}</p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>
                <strong className="font-display text-base text-foreground">
                  {bought.toFixed(1)} kWh
                </strong>{" "}
                bought
              </p>
              <p className="mt-1">
                <strong className="font-display text-base text-foreground">
                  {sold.toFixed(1)} kWh
                </strong>{" "}
                sold
              </p>
            </div>
          </div>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
            <motion.i
              className="block h-full bg-[image:var(--gradient-solar)]"
              initial={{ width: 0 }}
              animate={{ width: `${(bought / (bought + sold || 1)) * 100}%` }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
            <i className="block h-full flex-1 bg-primary/70" />
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-4">
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {["Type", "Counterparty", "Date", "Energy", "Price", "Total", "Status"].map(
                    (h) => (
                      <th key={h} className="px-5 py-4 text-left font-bold">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {transactions.map((t, i) => (
                    <motion.tr
                      key={t.id ?? `${t.type}-${t.date}-${i}`}
                      layout
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        delay: Math.min(i, 8) * 0.05,
                        duration: 0.5,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ backgroundColor: "var(--muted)" }}
                      className="cursor-default border-b border-border/60 last:border-0"
                    >
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            t.type === "BUY"
                              ? "bg-solar/15 text-solar-foreground"
                              : "bg-primary/12 text-primary"
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold">{t.peer}</td>
                      <td className="px-5 py-4 text-muted-foreground">{t.date}</td>
                      <td className="px-5 py-4">{t.kwh.toFixed(1)} kWh</td>
                      <td className="px-5 py-4 text-muted-foreground">${t.price.toFixed(2)}</td>
                      <td className="px-5 py-4 font-bold">{currency(t.total)}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <i className="size-1.5 rounded-full bg-primary" />
                          {t.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <p className="font-display text-xl font-extrabold">No trades yet</p>
                      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                        Buys, sells and grid settlements all land here with their fee and final
                        price, so every transaction can be audited later.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
