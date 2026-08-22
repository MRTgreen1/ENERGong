import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { DashboardService } from "@/client"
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

function MyEnergyContent() {
  const { data: summary } = useSuspenseQuery({
    queryFn: () => DashboardService.readDashboard(),
    queryKey: ["dashboard"],
  })

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      <StatCard label="Generation" value={formatKwh(summary.generation_kwh)} />
      <StatCard label="Usage" value={formatKwh(summary.usage_kwh)} />
      <StatCard label="Exported" value={formatKwh(summary.export_kwh)} />
      <StatCard label="Imported" value={formatKwh(summary.import_kwh)} />
      <StatCard label="Surplus" value={formatKwh(summary.surplus_kwh)} />
      <StatCard label="Deficit" value={formatKwh(summary.deficit_kwh)} />
      <StatCard
        label="Available to trade"
        value={formatKwh(summary.available_energy_kwh)}
      />
      <StatCard label="Balance" value={formatKwh(summary.energy_balance_kwh)} />
      {summary.stored_energy_kwh != null && (
        <StatCard
          label="Stored energy"
          value={formatKwh(summary.stored_energy_kwh)}
        />
      )}
      {summary.available_stored_energy_kwh != null && (
        <StatCard
          label="Available stored"
          value={formatKwh(summary.available_stored_energy_kwh)}
        />
      )}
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
    </div>
  )
}

export default MyEnergy
