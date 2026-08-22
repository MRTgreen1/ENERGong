import { motion, useInView } from "motion/react";
import { useRef, useState } from "react";
import { hours, production, usage } from "@/lib/energy";

const W = 720;
const H = 240;
const max = 10;

const toPath = (data: number[], close = false) => {
  const step = W / (data.length - 1);
  const pts = data.map((v, i) => [i * step, H - (v / max) * (H - 24) - 12] as const);
  let d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  if (close) d += ` L${W} ${H} L0 ${H} Z`;
  return d;
};

export function EnergyChart({
  supplyLabel = "Solar production",
  usageLabel = "Household usage",
}: {
  supplyLabel?: string;
  usageLabel?: string;
} = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [hover, setHover] = useState<number | null>(null);
  const step = W / (production.length - 1);

  return (
    <div ref={ref} className="select-none">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full overflow-visible">
          <defs>
            <linearGradient id="prodFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity="0.34" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.2, 0.45, 0.7, 0.95].map((p) => (
            <line
              key={p}
              x1="0"
              x2={W}
              y1={H * p}
              y2={H * p}
              stroke="var(--border)"
              strokeWidth="1"
            />
          ))}
          <motion.path
            d={toPath(production, true)}
            fill="url(#prodFill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: inView ? 1 : 0 }}
            transition={{ duration: 1, delay: 0.5 }}
          />
          <motion.path
            d={toPath(production)}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: inView ? 1 : 0 }}
            transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.path
            d={toPath(usage)}
            fill="none"
            stroke="var(--solar)"
            strokeWidth="2.5"
            strokeDasharray="6 8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: inView ? 1 : 0 }}
            transition={{ duration: 1.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
          {hover !== null && (
            <g>
              <line
                x1={hover * step}
                x2={hover * step}
                y1={0}
                y2={H}
                stroke="var(--primary)"
                strokeWidth="1.5"
                strokeOpacity="0.5"
              />
              {[production, usage].map((d, k) => (
                <circle
                  key={k}
                  cx={hover * step}
                  cy={H - (d[hover]! / max) * (H - 24) - 12}
                  r="6"
                  fill={k === 0 ? "var(--primary)" : "var(--solar)"}
                  stroke="var(--surface)"
                  strokeWidth="3"
                />
              ))}
            </g>
          )}
          {production.map((_, i) => (
            <rect
              key={i}
              x={i * step - step / 2}
              y={0}
              width={step}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-[var(--shadow-lift)]"
            style={{ left: `${(hover / (production.length - 1)) * 100}%` }}
          >
            <p className="font-semibold">{hours[hover]}</p>
            <p className="text-primary">{production[hover]!.toFixed(1)} kWh solar</p>
            <p className="text-solar">{usage[hover]!.toFixed(1)} kWh used</p>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <i className="size-2 rounded-full bg-primary" /> {supplyLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="size-2 rounded-full bg-solar" /> {usageLabel}
          </span>
        </div>
        <span>6am → now</span>
      </div>
    </div>
  );
}
