import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  listings as seedListings,
  transactions as seedTransactions,
  MARKET_STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
  type Listing,
  type Transaction,
} from "@/lib/energy";

export type MarketListing = Listing & { mine?: boolean };

type MarketCtx = {
  listings: MarketListing[];
  myListings: MarketListing[];
  transactions: Transaction[];
  /** Decrement a listing's available energy, record the trade in the ledger; removes the listing when it hits zero. Resolves once the "network" round-trip settles. */
  buy: (id: string, kwh: number) => Promise<void>;
  /** Add a listing owned by the current persona. */
  addListing: (l: {
    kwh: number;
    price: number;
    postcode: string;
    suburb: string;
    name: string;
  }) => Promise<MarketListing>;
  cancelListing: (id: string) => Promise<void>;
};

const Ctx = createContext<MarketCtx | null>(null);

export const useMarket = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMarket must be used inside MarketProvider");
  return c;
};

/** Simulated round-trip so buy/sell/cancel feel like real network calls instead of resolving instantly. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 420 + Math.random() * 260));

function loadListings(): MarketListing[] {
  if (typeof window === "undefined") return seedListings.map((l) => ({ ...l }));
  try {
    const raw = localStorage.getItem(MARKET_STORAGE_KEY);
    if (!raw) return seedListings.map((l) => ({ ...l }));
    const parsed = JSON.parse(raw) as MarketListing[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : seedListings.map((l) => ({ ...l }));
  } catch {
    return seedListings.map((l) => ({ ...l }));
  }
}

function persistListings(listings: MarketListing[]) {
  try {
    localStorage.setItem(MARKET_STORAGE_KEY, JSON.stringify(listings));
  } catch {
    /* ignore */
  }
}

function loadTransactions(): Transaction[] {
  if (typeof window === "undefined") return seedTransactions.map((t) => ({ ...t }));
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) return seedTransactions.map((t) => ({ ...t }));
    const parsed = JSON.parse(raw) as Transaction[];
    return Array.isArray(parsed) ? parsed : seedTransactions.map((t) => ({ ...t }));
  } catch {
    return seedTransactions.map((t) => ({ ...t }));
  }
}

function persistTransactions(transactions: Transaction[]) {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
  } catch {
    /* ignore */
  }
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const [listings, setListings] = useState<MarketListing[]>(() =>
    seedListings.map((l) => ({ ...l })),
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    seedTransactions.map((t) => ({ ...t })),
  );

  // Reconcile with anything saved from a previous session, after mount so SSR markup stays deterministic.
  useEffect(() => {
    setListings(loadListings());
    setTransactions(loadTransactions());
  }, []);

  const buy = useCallback(async (id: string, kwh: number) => {
    await settle();
    setListings((prev) => {
      const target = prev.find((l) => l.id === id);
      const next = prev
        .map((l) =>
          l.id === id ? { ...l, kwh: Math.max(0, Number((l.kwh - kwh).toFixed(2))) } : l,
        )
        .filter((l) => l.kwh > 0.001);
      persistListings(next);

      if (target) {
        const fee = 0.05;
        const entry: Transaction = {
          id: `T-${Math.floor(10000 + Math.random() * 89999)}`,
          type: "BUY",
          date: "Just now",
          peer: target.name,
          kwh,
          price: target.price,
          fee,
          total: -(kwh * target.price + fee),
          status: "Completed",
        };
        setTransactions((prevTx) => {
          const nextTx = [entry, ...prevTx];
          persistTransactions(nextTx);
          return nextTx;
        });
      }

      return next;
    });
  }, []);

  const addListing: MarketCtx["addListing"] = useCallback(async (l) => {
    await settle();
    const created: MarketListing = {
      id: `L-${Math.floor(100 + Math.random() * 899)}`,
      name: l.name,
      kind: "Residential",
      postcode: l.postcode,
      suburb: l.suburb,
      kwh: l.kwh,
      price: l.price,
      impact: "Your rooftop surplus",
      distanceKm: 0,
      mine: true,
    };
    setListings((prev) => {
      const next = [created, ...prev];
      persistListings(next);
      return next;
    });
    return created;
  }, []);

  const cancelListing = useCallback(async (id: string) => {
    await settle();
    setListings((prev) => {
      const next = prev.filter((l) => l.id !== id);
      persistListings(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      listings,
      myListings: listings.filter((l) => l.mine),
      transactions,
      buy,
      addListing,
      cancelListing,
    }),
    [listings, transactions, buy, addListing, cancelListing],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
