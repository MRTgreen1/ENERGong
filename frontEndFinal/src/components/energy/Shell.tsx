import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BatteryCharging,
  ChevronsUpDown,
  Gauge,
  Heart,
  Landmark,
  Menu,
  Moon,
  Repeat,
  Settings,
  Sparkles,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "./theme";
import { usePrefs } from "./prefs";
import { Magnetic } from "./motion-bits";
import { personas, type PersonaId } from "@/lib/energy";

const nav = [
  { to: "/", label: "Dashboard", icon: Gauge },
  { to: "/marketplace", label: "Marketplace", icon: Zap, count: 5 },
  { to: "/energy", label: "My Energy", icon: BatteryCharging },
  { to: "/transactions", label: "Transactions", icon: Repeat },
  { to: "/bank", label: "Energy Bank", icon: Heart },
  { to: "/council", label: "Council View", icon: Landmark },
] as const;

function Spotlight() {
  const [p, setP] = useState({ x: -400, y: -400 });
  useEffect(() => {
    const h = (e: PointerEvent) => setP({ x: e.clientX, y: e.clientY });
    window.addEventListener("pointermove", h);
    return () => window.removeEventListener("pointermove", h);
  }, []);
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
      style={{
        background: `radial-gradient(520px circle at ${p.x}px ${p.y}px, var(--spotlight), transparent 70%)`,
      }}
    />
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      aria-label="Toggle theme"
      onClick={(e) => toggle({ x: e.clientX, y: e.clientY })}
      className="relative grid size-9 place-items-center overflow-hidden rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:text-foreground"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ y: 14, opacity: 0, rotate: -40 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: -14, opacity: 0, rotate: 40 }}
          transition={{ duration: 0.28 }}
          className="absolute"
        >
          {theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function LiveTicker() {
  const [i, setI] = useState(0);
  const items = [
    "892 kWh traded in Wollongong today",
    "247 households currently participating",
    "38.6 kWh local surplus available now",
    "Grid reference price $0.10 / kWh",
  ];
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % items.length), 3800);
    return () => clearInterval(t);
  }, [items.length]);
  return (
    <div className="relative hidden h-5 w-72 overflow-hidden text-xs text-muted-foreground md:block">
      <AnimatePresence mode="wait">
        <motion.span
          key={i}
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -16, opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0 flex items-center gap-2"
        >
          <i className="size-1.5 rounded-full bg-primary animate-energy-pulse" />
          {items[i]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function PersonaSwitcher() {
  const { prefs, setPrefs } = usePrefs();
  const [open, setOpen] = useState(false);
  const current = personas[prefs.persona] ?? personas.alex;
  const initials = current.name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const pick = (id: PersonaId) => {
    const p = personas[id];
    setPrefs({ persona: id, name: p.name, postcode: p.postcode });
    setOpen(false);
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 overflow-hidden rounded-2xl border border-sidebar-border bg-surface p-1 shadow-[var(--shadow-lift)]"
          >
            <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              View as
            </p>
            {(Object.values(personas) as (typeof personas)[PersonaId][]).map((p) => (
              <button
                key={p.id}
                onClick={() => pick(p.id)}
                className={cn(
                  "w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted",
                  p.id === current.id && "bg-muted",
                )}
              >
                <span className="flex items-center gap-2 text-xs font-bold">
                  {p.name}
                  {!p.hasSolar && (
                    <span className="rounded-full bg-primary/12 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                      NO ROOF
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{p.role}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Switch demo persona"
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl border border-sidebar-border bg-surface/60 p-3 text-left transition-colors hover:bg-muted"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
          {initials}
        </span>
        <span className="min-w-0 flex-1 text-xs">
          <span className="block truncate font-bold">{prefs.name || current.name}</span>
          <span className="block truncate text-muted-foreground">{current.role}</span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
    </div>
  );
}

/** Brief structural placeholder while a route swaps in. */
function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[1180px] animate-pulse" aria-hidden>
      <div className="mb-8 space-y-3">
        <div className="h-3 w-32 rounded-full bg-muted" />
        <div className="h-10 w-72 max-w-full rounded-xl bg-muted" />
        <div className="h-3 w-96 max-w-full rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-border bg-muted/60" />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="h-72 rounded-2xl border border-border bg-muted/60 lg:col-span-2" />
        <div className="h-72 rounded-2xl border border-border bg-muted/60" />
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [eggs, setEggs] = useState(0);
  const [loading, setLoading] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 380);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <div className="relative min-h-screen aurora">
      <Spotlight />
      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-sidebar-border bg-sidebar/85 px-4 py-6 backdrop-blur-xl transition-transform duration-500 lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            onClick={() => setEggs((e) => e + 1)}
            className="flex items-center gap-2 px-2 text-left"
            aria-label="EnerGong"
          >
            <img
              src="/energong-logo.png"
              alt="EnerGong"
              width={180}
              height={45}
              className="h-10 w-auto object-contain"
              loading="eager"
            />
          </button>
          <p className="mt-6 px-2 text-[10px] font-bold tracking-[0.18em] text-muted-foreground">
            WOLLONGONG COMMUNITY
          </p>

          <nav className="mt-3 flex flex-col gap-1" aria-label="Main">
            {nav.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "text-sidebar-accent-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-sidebar-accent shadow-[inset_0_0_0_1px_var(--sidebar-border)]"
                    />
                  )}
                  <item.icon
                    className={cn(
                      "relative size-4 transition-transform duration-300 group-hover:scale-110",
                      active && "text-primary",
                    )}
                  />
                  <span className="relative">{item.label}</span>
                  {"count" in item && item.count ? (
                    <span className="relative ml-auto rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary">
                      {item.count}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <div className="my-2 h-px bg-sidebar-border" />
            <Link
              to="/settings"
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                pathname === "/settings"
                  ? "text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {pathname === "/settings" && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-sidebar-accent shadow-[inset_0_0_0_1px_var(--sidebar-border)]"
                />
              )}
              <Settings className="relative size-4 transition-transform duration-500 group-hover:rotate-90" />
              <span className="relative">Settings</span>
            </Link>
          </nav>

          <div className="mt-auto space-y-3">
            <AnimatePresence>
              {eggs >= 5 && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl border border-primary/30 bg-primary/10 p-3 text-[11px] text-foreground"
                >
                  <Sparkles className="mb-1 size-3.5 text-primary" />
                  Prototype build — data is indicative, not metered.
                </motion.div>
              )}
            </AnimatePresence>
            <PersonaSwitcher />
          </div>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
          />
        )}

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-[264px]">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/70 px-4 py-3 backdrop-blur-xl md:px-8">
            <button
              className="grid size-9 place-items-center rounded-full border border-border lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-label="Open menu"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
            <LiveTicker />
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <Magnetic>
                <Link
                  to="/marketplace"
                  className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.03]"
                >
                  Trade energy
                </Link>
              </Magnetic>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 pb-24 pt-6 md:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={loading ? "loading" : pathname}
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -12, filter: "blur(8px)" }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                {loading ? <PageSkeleton /> : children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}

export function PageHead({
  eyebrow,
  title,
  sub,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  sub: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <div className="mt-2 font-display text-4xl font-extrabold leading-[0.95] tracking-tight md:text-5xl">
          {title}
        </div>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">{sub}</p>
      </div>
      {action}
    </div>
  );
}
