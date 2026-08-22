import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { MapPin, Sun, TrendingDown, TrendingUp, Zap } from "lucide-react"
import { Suspense } from "react"

import { DashboardService, ProfileService } from "@/client"
import { BatteryStorageCard } from "@/components/Common/BatteryStorageCard"
import { CommunityProfileNudge } from "@/components/Common/CommunityProfileNudge"
import { ProductionUsageChart } from "@/components/Common/ProductionUsageChart"
import { StatCard } from "@/components/Common/StatCard"
import { StatusBadge } from "@/components/Common/StatusBadge"
import CreateListing from "@/components/Marketplace/CreateListing"
import PendingDashboard from "@/components/Pending/PendingDashboard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import useAuth from "@/hooks/useAuth"
import { useLocalContextLabel } from "@/hooks/useLocalContextLabel"
import { formatKwh, formatPrice } from "@/utils"

function getDashboardQueryOptions() {
  return {
    queryFn: () => DashboardService.readDashboard(),
    queryKey: ["dashboard"],
  }
}

export const Route = createFileRoute("/_layout/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [{ title: "Dashboard - ENERGong" }],
  }),
})

function getDashboardHistoryQueryOptions() {
  return {
    queryFn: () => DashboardService.readDashboardHistory(),
    queryKey: ["dashboard-history"],
  }
}

function LocalContextLine() {
  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => ProfileService.readMyProfile(),
  })
  const localContext = useLocalContextLabel(profile?.postcode)

  if (!profile?.postcode) return null

  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <MapPin className="size-3.5" />
      {profile.postcode}
      {profile.suburb ? ` · ${profile.suburb}` : null}
      {localContext ? (
        <span className="text-muted-foreground/70">
          &middot; Local energy activity: {localContext.label.toLowerCase()}
        </span>
      ) : null}
    </p>
  )
}

function DashboardContent() {
  const { data: summary } = useSuspenseQuery(getDashboardQueryOptions())
  const { data: history } = useSuspenseQuery(getDashboardHistoryQueryOptions())

  const surplus = Number(summary.surplus_kwh)
  const deficit = Number(summary.deficit_kwh)
  const netKwh = surplus - deficit
  const hasSurplus = netKwh >= 0
  const hasBattery = summary.stored_energy_kwh != null

  return (
    <div className="flex flex-col gap-6">
      <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
        <CardContent className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                Your energy today
              </p>
              <div className="mt-3 flex items-baseline gap-3">
                <span
                  className={`text-4xl font-bold tabular-nums ${hasSurplus ? "text-success" : "text-warning"}`}
                >
                  {hasSurplus ? "+" : "-"}
                  {formatKwh(Math.abs(netKwh))}
                </span>
                <Badge variant={hasSurplus ? "success" : "warning"}>
                  {hasSurplus ? "Surplus available" : "Running a deficit"}
                </Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Sun className="size-4 text-success" />
                Generation
                <span className="font-medium text-foreground">
                  {formatKwh(summary.generation_kwh)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Zap className="size-4 text-chart-4" />
                Usage
                <span className="font-medium text-foreground">
                  {formatKwh(summary.usage_kwh)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 gap-3">
            <CreateListing
              trigger={
                <Button size="lg" disabled={!hasSurplus}>
                  <TrendingUp />
                  Sell Surplus
                </Button>
              }
            />
            <Button size="lg" variant="outline" asChild>
              <Link to="/marketplace">Browse marketplace</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Production vs Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductionUsageChart readings={history} />
          </CardContent>
        </Card>

        {hasBattery ? (
          <BatteryStorageCard
            storedKwh={Number(summary.stored_energy_kwh)}
            listedKwh={Number(summary.available_stored_energy_kwh)}
          />
        ) : (
          <StatCard
            label="Available to trade"
            value={formatKwh(summary.available_energy_kwh)}
            icon={TrendingUp}
            tone="positive"
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Energy balance"
          value={formatKwh(summary.energy_balance_kwh)}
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
          tone={deficit > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Active listings"
          value={String(summary.active_listings.length)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your active listings</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.active_listings.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no active listings.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Postcode</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Price / kWh</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.active_listings.map((listing) => (
                    <TableRow key={listing.id}>
                      <TableCell className="text-muted-foreground">
                        {listing.postcode}
                      </TableCell>
                      <TableCell>{formatKwh(listing.remaining_kwh)}</TableCell>
                      <TableCell>
                        {formatPrice(listing.price_per_kwh)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={listing.status ?? "ACTIVE"} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.recent_transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No transactions yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.recent_transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="text-muted-foreground">
                        {transaction.transaction_type === "PEER_TRADE"
                          ? "Peer trade"
                          : "Grid sale"}
                      </TableCell>
                      <TableCell>{formatKwh(transaction.amount_kwh)}</TableCell>
                      <TableCell>{formatPrice(transaction.total)}</TableCell>
                      <TableCell>
                        <StatusBadge status={transaction.status ?? "PENDING"} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Dashboard() {
  const { user: currentUser } = useAuth()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Hi, {currentUser?.full_name || currentUser?.email} 👋
        </h1>
        <p className="text-muted-foreground">
          Here's how your energy is looking today
        </p>
        <LocalContextLine />
      </div>

      <CommunityProfileNudge />

      <Suspense fallback={<PendingDashboard />}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}

export default Dashboard
