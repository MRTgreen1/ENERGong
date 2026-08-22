import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { PlusCircle, Store } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useMarket } from "./market";
import { priceBand } from "@/lib/energy";

/** Producer side of the loop: what Alex has on the market, and how to pull it. */
export function MyListings() {
  const { myListings, cancelListing } = useMarket();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const total = myListings.reduce((a, l) => a + l.kwh, 0);
  const value = myListings.reduce((a, l) => a + l.kwh * l.price, 0);

  const handleCancel = async (id: string) => {
    setCancelling(id);
    await cancelListing(id);
    setCancelling(null);
    toast(`Listing ${id} withdrawn from the market`);
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-4">
        <Store className="size-4 text-primary" />
        <h2 className="text-lg font-bold">My listings</h2>
        {myListings.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {total.toFixed(1)} kWh on the market · up to ${value.toFixed(2)} if it all sells
          </span>
        )}
        <Link
          to="/marketplace"
          search={{}}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
        >
          <PlusCircle className="size-3.5" /> List surplus
        </Link>
      </div>

      {myListings.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="font-display text-xl font-extrabold">Nothing listed yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Your surplus is currently exported to the grid at the ${priceBand.reference.toFixed(2)}{" "}
            feed-in reference rate. List it locally to earn up to ${priceBand.max.toFixed(2)} /kWh
            instead.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {["Listing", "Postcode", "Available", "Price", ""].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {myListings.map((l) => (
                  <motion.tr
                    key={l.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-5 py-3.5 font-semibold">{l.name}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {l.postcode} {l.suburb}
                    </td>
                    <td className="px-5 py-3.5">{l.kwh.toFixed(1)} kWh</td>
                    <td className="px-5 py-3.5 font-bold text-primary">
                      ${l.price.toFixed(2)}/kWh
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleCancel(l.id)}
                        disabled={cancelling === l.id}
                        className="rounded-full border border-border px-4 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:cursor-wait disabled:opacity-50"
                      >
                        {cancelling === l.id ? "Cancelling…" : "Cancel"}
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
