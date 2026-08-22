import { HeartHandshake, Scale, Zap } from "lucide-react";
import { usePrefs } from "./prefs";
import { Modal } from "./dialog";
import { personas, priceBand, gridRate, type PersonaId } from "@/lib/energy";

/**
 * Ten-second frame shown once on a first visit: what this market is, what the
 * fairness cap does, and which demo account you're looking through.
 */
export function Intro() {
  const { prefs, setPrefs, hydrated } = usePrefs();
  const open = hydrated && !prefs.seenIntro;

  const start = (id: PersonaId) => {
    const p = personas[id];
    setPrefs({ seenIntro: true, persona: id, name: p.name, postcode: p.postcode });
  };

  return (
    <Modal
      open={open}
      onClose={() => setPrefs({ seenIntro: true })}
      label="How EnerGong works"
      className="max-w-lg"
    >
      <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
        Wollongong prototype
      </p>
      <h2 className="mt-1 font-display text-2xl font-extrabold">How this works</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        A peer-to-peer energy market for one community: rooftop owners sell surplus to neighbours,
        and anyone who falls short can draw on a no-fault Energy Bank.
      </p>

      <ul className="mt-5 space-y-3 text-sm">
        <li className="flex gap-3">
          <Zap className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            <strong>Local trade.</strong> Buy kWh from homes, businesses and community batteries
            within a few km, instead of buying it all at the ${gridRate.toFixed(2)} retail rate.
          </span>
        </li>
        <li className="flex gap-3">
          <Scale className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            <strong>Fairness cap.</strong> Every price is held between ${priceBand.min.toFixed(2)}{" "}
            and ${priceBand.max.toFixed(2)} /kWh — sellers beat the feed-in tariff, buyers can't be
            priced out when supply is tight.
          </span>
        </li>
        <li className="flex gap-3">
          <HeartHandshake className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            <strong>Energy Bank.</strong> Donated credits, reviewed by an NGO partner, for
            households that can't cover a bad week.
          </span>
        </li>
      </ul>

      <p className="mt-6 text-xs font-bold">Start as</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {(Object.values(personas) as (typeof personas)[PersonaId][]).map((p) => (
          <button
            key={p.id}
            onClick={() => start(p.id)}
            className="rounded-2xl border border-border p-4 text-left transition-colors hover:border-primary hover:bg-muted"
          >
            <span className="block text-sm font-bold">{p.name}</span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">{p.role}</span>
            <span className="mt-2 block text-[11px] text-muted-foreground">{p.housing}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-[11px] text-muted-foreground">
        Prototype data — figures are indicative, not metered. You can switch accounts any time from
        the sidebar. Grounded in a real Endeavour Energy community-battery deployment in Warrawong
        and Dapto — see the Council View in the sidebar for the full briefing.
      </p>
    </Modal>
  );
}
