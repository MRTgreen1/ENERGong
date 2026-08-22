import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Sun, TrendingDown, TrendingUp, Wallet, Zap } from "lucide-react"
import type { ReactNode } from "react"
import { Suspense } from "react"

import { DashboardService } from "@/client"
import { BatteryStorageCard } from "@/components/Common/BatteryStorageCard"
import { LocalEnergyContext } from "@/components/Common/LocalEnergyContext"
import { StatCard } from "@/components/Common/StatCard"
import SellToGrid from "@/components/MyEnergy/SellToGrid"
import PendingDashboard from "@/components/Pending/PendingDashboard"
import { formatKwh } from "@/utils"

export const Route = createFileRoute("/_layout/my-energy")({
  component: MyEnergy,
  head: () => ({
    meta: [{ title: "My Energy - ENERGong" }],
  }),
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{children}</div>
    </div>
  )
}

function MyEnergyContent() {
  const { data: summary } = useSuspenseQuery({
    queryFn: () => DashboardService.readDashboard(),
    queryKey: ["dashboard"],
  })

  const hasBattery = summary.stored_energy_kwh != null

  return (
    <div className="flex flex-col gap-8">
      <Section title="Energy today">
        <StatCard
          label="Generation"
          value={formatKwh(summary.generation_kwh)}
          icon={Sun}
        />
        <StatCard
          label="Usage"
          value={formatKwh(summary.usage_kwh)}
          icon={Zap}
        />
        <StatCard
          label="Surplus"
          value={formatKwh(summary.surplus_kwh)}
          icon={TrendingUp}
          tone="positive"
        />
        <StatCard
          label="Deficit"
          value={formatKwh(summary.deficit_kwh)}
          icon={TrendingDown}
          tone={Number(summary.deficit_kwh) > 0 ? "warning" : "default"}
        />
      </Section>

      <Section title="Exchanged with the grid">
        <StatCard label="Exported" value={formatKwh(summary.export_kwh)} />
        <StatCard label="Imported" value={formatKwh(summary.import_kwh)} />
      </Section>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          <StatCard
            label="Available to trade"
            value={formatKwh(summary.available_energy_kwh)}
            icon={TrendingUp}
            tone="positive"
          />
          <StatCard
            label="Energy credits"
            value={formatKwh(summary.energy_balance_kwh)}
            icon={Wallet}
          />
        </div>
        {hasBattery && (
          <BatteryStorageCard
            storedKwh={Number(summary.stored_energy_kwh)}
            listedKwh={Number(summary.available_stored_energy_kwh)}
          />
        )}
      </div>
    </div>
  )
}

function MyEnergy() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Energy</h1>
          <p className="text-muted-foreground">
            Your generation, usage, and surplus at a glance
          </p>
        </div>
        <SellToGrid />
      </div>
      <Suspense fallback={<PendingDashboard />}>
        <MyEnergyContent />
      </Suspense>
      <LocalEnergyContext />
    </div>
  )
}

export default MyEnergy
