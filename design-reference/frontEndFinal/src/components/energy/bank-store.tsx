import { useCallback, useEffect, useState } from "react";
import {
  supportRequests as seedRequests,
  BANK_STORAGE_KEY,
  type SupportRequest,
} from "@/lib/energy";

/** Simulated NGO-review round-trip so triage decisions don't resolve instantly. */
export const settleReview = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 380 + Math.random() * 260));

function load(): SupportRequest[] {
  if (typeof window === "undefined") return seedRequests.map((r) => ({ ...r }));
  try {
    const raw = localStorage.getItem(BANK_STORAGE_KEY);
    if (!raw) return seedRequests.map((r) => ({ ...r }));
    const parsed = JSON.parse(raw) as SupportRequest[];
    return Array.isArray(parsed) ? parsed : seedRequests.map((r) => ({ ...r }));
  } catch {
    return seedRequests.map((r) => ({ ...r }));
  }
}

function persist(requests: SupportRequest[]) {
  try {
    localStorage.setItem(BANK_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    /* ignore */
  }
}

/**
 * Shared, persisted Energy Bank queue. A submitted request lands here
 * immediately so the same NGO triage view that approves/rejects requests
 * also receives what a household just submitted — the two halves of the
 * Bank were previously disconnected (submit just closed a modal).
 */
export function useBankRequests() {
  const [requests, setRequests] = useState<SupportRequest[]>(() =>
    seedRequests.map((r) => ({ ...r })),
  );

  useEffect(() => {
    setRequests(load());
  }, []);

  const submit = useCallback(
    (entry: {
      peer: string;
      postcode: string;
      kwh: number;
      purpose: string;
      urgency: SupportRequest["urgency"];
    }) => {
      const created: SupportRequest = {
        id: `EB-${Math.floor(1000 + Math.random() * 8999)}`,
        submitted: "Just now",
        status: "Pending",
        ...entry,
      };
      setRequests((prev) => {
        const next = [created, ...prev];
        persist(next);
        return next;
      });
      return created;
    },
    [],
  );

  const decide = useCallback(
    (id: string, decision: { status: "Approved" | "Rejected"; reason?: string }) => {
      setRequests((prev) => {
        const next = prev.map((r) => (r.id === id ? { ...r, ...decision } : r));
        persist(next);
        return next;
      });
    },
    [],
  );

  return { requests, submit, decide };
}
