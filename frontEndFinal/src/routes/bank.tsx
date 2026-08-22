import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { HeartHandshake, Inbox, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHead } from "@/components/energy/Shell";
import { Counter, Magnetic, Reveal } from "@/components/energy/motion-bits";
import { Modal } from "@/components/energy/dialog";
import { useBankRequests, settleReview } from "@/components/energy/bank-store";
import { usePrefs } from "@/components/energy/prefs";
import { personas } from "@/lib/energy";

export const Route = createFileRoute("/bank")({
  head: () => ({
    meta: [
      { title: "Energy Bank — EnerGong" },
      {
        name: "description",
        content:
          "Community energy support: request notional credits when peer surplus runs out, and follow how local requests are triaged.",
      },
      { property: "og:title", content: "Energy Bank — EnerGong" },
      {
        property: "og:description",
        content: "A safety net of donated solar credits for Wollongong households.",
      },
    ],
  }),
  component: Bank,
});

const rejectReasons = [
  "Duplicate request this week",
  "Covered by peer supply nearby",
  "Needs a hardship referral first",
];

function urgencyFor(kwh: number): "Low" | "Medium" | "High" {
  return kwh >= 12 ? "High" : kwh >= 6 ? "Medium" : "Low";
}

function Bank() {
  const { prefs } = usePrefs();
  const persona = personas[prefs.persona] ?? personas.alex;
  const { requests, submit, decide } = useBankRequests();
  const [open, setOpen] = useState(false);
  const [kwh, setKwh] = useState(8);
  const [purpose, setPurpose] = useState("Household electricity");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState(rejectReasons[0]!);
  const [working, setWorking] = useState<string | null>(null);

  const pending = requests.filter((r) => r.status === "Pending");
  const rejectingReq = requests.find((r) => r.id === rejecting) ?? null;

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow="Community support"
        title={
          <>
            Energy <span className="text-gradient-solar">Bank</span>
          </>
        }
        sub="When no peer surplus is available, donated community credits keep the lights on. Requests are reviewed by a local NGO partner."
        action={
          <Magnetic>
            <button
              onClick={() => setOpen(true)}
              className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
            >
              Request support
            </button>
          </Magnetic>
        }
      />

      <Reveal>
        <div className="surface-card p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-lg">
              <HeartHandshake className="size-6 text-primary" />
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight">
                63 local donors currently supply the pool.
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Households donate part of their surplus instead of exporting it. Requests are
                reviewed by an NGO partner, usually within 18 minutes, and settled as credits — no
                bill, no repayment.
              </p>
            </div>
            <div className="grid w-full grid-cols-2 gap-4 sm:w-auto">
              {[
                ["Pool balance", 84.5, " kWh"],
                ["Donors", 63, ""],
                ["Approved today", 12, ""],
                ["Median wait", 18, " min"],
              ].map(([l, v, u]) => (
                <div
                  key={l as string}
                  className="rounded-2xl border border-border bg-surface/70 p-4"
                >
                  <span className="text-[11px] text-muted-foreground">{l as string}</span>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    <Counter
                      value={v as number}
                      decimals={(v as number) % 1 ? 1 : 0}
                      suffix={u as string}
                    />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-4">
        <div className="surface-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-6 py-4">
            <ShieldCheck className="size-4 text-primary" />
            <h2 className="text-lg font-bold">NGO triage queue</h2>
            <span className="ml-auto rounded-full bg-primary/12 px-3 py-1 text-[11px] font-bold text-primary">
              {pending.length} pending
            </span>
          </div>

          {requests.length === 0 ? (
            <EmptyQueue />
          ) : (
            <div className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {requests.map((r, i) => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.05, duration: 0.5 }}
                    className="flex flex-wrap items-center gap-4 px-6 py-4"
                  >
                    <span className="font-mono text-xs font-bold text-primary">{r.id}</span>
                    <div className="min-w-[160px]">
                      <p className="text-sm font-bold">{r.peer}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.postcode} · {r.purpose}
                      </p>
                    </div>
                    <span className="font-display text-lg font-extrabold">
                      {r.kwh.toFixed(1)} kWh
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        r.urgency === "High"
                          ? "bg-destructive/12 text-destructive"
                          : r.urgency === "Medium"
                            ? "bg-solar/15 text-solar-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {r.urgency} urgency
                    </span>
                    <span className="text-xs text-muted-foreground">{r.submitted}</span>
                    <div className="ml-auto flex items-center gap-2">
                      <AnimatePresence mode="wait" initial={false}>
                        {r.status !== "Pending" ? (
                          <motion.span
                            key="done"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={`rounded-full px-4 py-2 text-right text-xs font-bold ${
                              r.status === "Approved"
                                ? "bg-primary/12 text-primary"
                                : "bg-destructive/12 text-destructive"
                            }`}
                          >
                            {r.status === "Approved" ? "✓ Allocated" : "✕ Rejected"}
                            {r.reason && (
                              <span className="ml-2 font-semibold opacity-80">{r.reason}</span>
                            )}
                          </motion.span>
                        ) : working === r.id ? (
                          <motion.span
                            key="working"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-muted-foreground"
                          >
                            <i className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            Reviewing…
                          </motion.span>
                        ) : (
                          <motion.span
                            key="btns"
                            exit={{ scale: 0.8, opacity: 0 }}
                            className="flex gap-2"
                          >
                            <button
                              onClick={() => {
                                setRejecting(r.id);
                                setReason(rejectReasons[0]!);
                              }}
                              className="rounded-full border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                            >
                              Reject
                            </button>
                            <button
                              onClick={async () => {
                                setWorking(r.id);
                                await settleReview();
                                setWorking(null);
                                decide(r.id, { status: "Approved" });
                                toast.success(`${r.kwh} kWh allocated to ${r.peer}`);
                              }}
                              className="rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background transition-transform hover:scale-105"
                            >
                              Approve
                            </button>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {requests.length > 0 && pending.length === 0 && (
            <p className="border-t border-border px-6 py-4 text-xs text-muted-foreground">
              Queue cleared — every request in this batch has a decision. Rejections are logged with
              a reason and can be appealed by the household.
            </p>
          )}
        </div>
      </Reveal>

      {/* Reject with a reason — a queue that can only say yes isn't triage. */}
      <Modal
        open={!!rejectingReq}
        onClose={() => setRejecting(null)}
        label="Reject support request"
      >
        {rejectingReq && (
          <>
            <p className="text-[11px] font-bold uppercase tracking-widest text-destructive">
              Triage decision
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">Reject {rejectingReq.id}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {rejectingReq.peer} · {rejectingReq.kwh.toFixed(1)} kWh · {rejectingReq.purpose}
            </p>

            <label htmlFor="reject-reason" className="mt-6 block text-xs font-bold">
              Reason (shared with the household)
            </label>
            <select
              id="reject-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
            >
              {rejectReasons.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <p className="mt-3 rounded-xl bg-muted p-3 text-[11px] text-muted-foreground">
              Rejections never cut supply — the household stays on their existing retail contract
              and can re-apply or appeal with a support worker.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setRejecting(null)}
                disabled={working === rejectingReq.id}
                className="flex-1 rounded-full border border-border py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setWorking(rejectingReq.id);
                  await settleReview();
                  setWorking(null);
                  decide(rejectingReq.id, { status: "Rejected", reason });
                  setRejecting(null);
                  toast(`${rejectingReq.id} rejected — ${reason}`);
                }}
                disabled={working === rejectingReq.id}
                className="flex-[1.4] rounded-full bg-destructive py-3 text-sm font-bold text-destructive-foreground disabled:cursor-wait disabled:opacity-70"
              >
                {working === rejectingReq.id ? "Confirming…" : "Confirm rejection"}
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} label="Request energy support">
        <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
          Support request
        </p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Request energy support</h2>
        <label htmlFor="bank-kwh" className="mt-6 block text-xs font-bold">
          How much do you need?
        </label>
        <input
          id="bank-kwh"
          type="range"
          min={1}
          max={20}
          step={0.5}
          value={kwh}
          onChange={(e) => setKwh(Number(e.target.value))}
          className="mt-3 w-full accent-[var(--primary)]"
        />
        <p className="mt-2 text-center font-display text-3xl font-extrabold">
          {kwh.toFixed(1)} kWh
        </p>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          About {(kwh * 3).toFixed(0)} hours of essential household use
        </p>

        <label htmlFor="bank-purpose" className="mt-5 block text-xs font-bold">
          What's it for?
        </label>
        <select
          id="bank-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
        >
          {[
            "Household electricity",
            "Essential appliances",
            "Heating / cooling",
            "Medical equipment",
          ].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>

        <button
          onClick={() => {
            setOpen(false);
            submit({
              peer: prefs.name || persona.name,
              postcode: prefs.postcode,
              kwh,
              purpose,
              urgency: urgencyFor(kwh),
            });
            toast.success("Request submitted — it's now in the NGO triage queue");
          }}
          className="mt-6 w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
        >
          Submit request
        </button>
      </Modal>
    </div>
  );
}

function EmptyQueue() {
  return (
    <div className="px-6 py-16 text-center">
      <Inbox className="mx-auto size-6 text-muted-foreground" />
      <p className="mt-3 font-display text-xl font-extrabold">No requests waiting</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        Every household in the network is covered by peer supply right now. New requests appear here
        the moment they're submitted.
      </p>
    </div>
  );
}
