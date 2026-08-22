import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Suspense } from "react"

import { DashboardService } from "@/client"
import { StatCard } from "@/components/Common/StatCard"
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

function DashboardContent() {
  const { data: summary } = useSuspenseQuery(getDashboardQueryOptions())

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        <StatCard
          label="Generation"
          value={formatKwh(summary.generation_kwh)}
        />
        <StatCard label="Usage" value={formatKwh(summary.usage_kwh)} />
        <StatCard label="Surplus" value={formatKwh(summary.surplus_kwh)} />
        <StatCard label="Deficit" value={formatKwh(summary.deficit_kwh)} />
        <StatCard
          label="Available to trade"
          value={formatKwh(summary.available_energy_kwh)}
        />
        <StatCard
          label="Balance"
          value={formatKwh(summary.energy_balance_kwh)}
        />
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
                        <Badge variant="secondary">{listing.status}</Badge>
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
                        <Badge
                          variant={
                            transaction.status === "COMPLETED"
                              ? "default"
                              : transaction.status === "FAILED"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {transaction.status}
                        </Badge>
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl truncate max-w-sm">
            Hi, {currentUser?.full_name || currentUser?.email} 👋
          </h1>
          <p className="text-muted-foreground">
            Here's how your energy is looking today
          </p>
        </div>
        <Button asChild>
          <Link to="/marketplace">Go to marketplace</Link>
        </Button>
      </div>

      <Suspense fallback={<PendingDashboard />}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}

export default Dashboard
