import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  BatteryCharging,
  Home,
  Landmark,
  MapPin,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react"
import { Suspense } from "react"

import {
  CommunityService,
  EnergyBankService,
  NgoService,
  UsersService,
} from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import { PageHead } from "@/components/Common/PageHead"
import { StatCard } from "@/components/Common/StatCard"
import { CommunityEnergyMap } from "@/components/EnergyBank/CommunityEnergyMap"
import { columns } from "@/components/EnergyBank/columns"
import { RequestReviewCard } from "@/components/EnergyBank/RequestReviewCard"
import RequestSupport from "@/components/EnergyBank/RequestSupport"
import { SuburbEquity } from "@/components/EnergyBank/SuburbEquity"
import PendingEnergyRequests from "@/components/Pending/PendingEnergyRequests"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatKwh } from "@/utils"

export const Route = createFileRoute("/_layout/energy-bank")({
  component: EnergyBank,
  head: () => ({
    meta: [{ title: "Energy Bank - ENERGong" }],
  }),
})

function MyRequestsContent({ userId }: { userId: string }) {
  const { data: requests } = useSuspenseQuery({
    queryFn: () => EnergyBankService.readUserEnergyBankRequests({ userId }),
    queryKey: ["energy-bank-requests", userId],
  })

  if (requests.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed py-16 text-center text-sm text-muted-foreground">
        You haven't requested Energy Bank support.
      </p>
    )
  }

  return <DataTable columns={columns} data={requests} />
}

function ReviewQueueContent() {
  const { data: requests } = useSuspenseQuery({
    queryFn: () => NgoService.listPendingRequests(),
    queryKey: ["energy-bank-review-queue"],
  })

  const totalRequested = requests.reduce(
    (sum, r) => sum + Number(r.amount_kwh),
    0,
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Pending requests" value={String(requests.length)} />
        <StatCard label="Energy requested" value={formatKwh(totalRequested)} />
      </div>

      {requests.length === 0 ? (
        <p className="rounded-2xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No pending requests to review.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {requests.map((request) => (
            <RequestReviewCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  )
}

function CommunityEnergyContent() {
  const { data: stats } = useSuspenseQuery({
    queryFn: () => CommunityService.readCommunityImpact(),
    queryKey: ["community-impact"],
  })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        EnerGong Community Priority is a prototype mechanism for improving
        equitable local energy access — not an official Wollongong Council
        metric. Figures below reflect trading activity on this platform only.
      </p>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard
          label="Energy traded"
          value={formatKwh(stats.energy_traded_kwh)}
          icon={Zap}
        />
        <StatCard
          label="Households participating"
          value={String(stats.households_participating)}
          icon={Users}
        />
        <StatCard
          label="Residential buyers without solar"
          value={String(stats.residential_buyers_without_solar)}
          icon={Home}
        />
        <StatCard
          label="Battery energy shared"
          value={formatKwh(stats.battery_energy_shared_kwh)}
          icon={BatteryCharging}
        />
        <StatCard
          label="Energy Bank requests"
          value={String(stats.energy_bank_requests)}
          icon={Landmark}
        />
      </div>

      {(stats.highest_demand_postcode || stats.highest_supply_postcode) && (
        <div className="grid gap-4 md:grid-cols-2">
          {stats.highest_demand_postcode && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
                  <TrendingUp className="size-4 text-warning" />
                  Highest marketplace demand
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-lg font-semibold">
                  <MapPin className="size-4 text-muted-foreground" />
                  {stats.highest_demand_postcode.postcode}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatKwh(stats.highest_demand_postcode.total_kwh)} purchased
                </span>
              </CardContent>
            </Card>
          )}
          {stats.highest_supply_postcode && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
                  <TrendingDown className="size-4 text-success" />
                  Highest available supply
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-lg font-semibold">
                  <MapPin className="size-4 text-muted-foreground" />
                  {stats.highest_supply_postcode.postcode}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatKwh(stats.highest_supply_postcode.total_kwh)} available
                </span>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <SuburbEquity />
      </Suspense>

      <Suspense
        fallback={<Skeleton className="h-[480px] w-full rounded-2xl" />}
      >
        <CommunityEnergyMap />
      </Suspense>
    </div>
  )
}

function EnergyBankContent() {
  const { data: currentUser } = useSuspenseQuery({
    queryFn: UsersService.readUserMe,
    queryKey: ["currentUser"],
  })
  const isReviewer = currentUser.is_energy_bank || currentUser.is_superuser

  if (!isReviewer) {
    return (
      <Suspense fallback={<PendingEnergyRequests />}>
        <MyRequestsContent userId={currentUser.id} />
      </Suspense>
    )
  }

  return (
    <Tabs defaultValue="queue">
      <TabsList>
        <TabsTrigger value="queue">Review queue</TabsTrigger>
        <TabsTrigger value="mine">My requests</TabsTrigger>
        <TabsTrigger value="community">Community Energy</TabsTrigger>
      </TabsList>
      <TabsContent value="queue">
        <Suspense fallback={<PendingEnergyRequests />}>
          <ReviewQueueContent />
        </Suspense>
      </TabsContent>
      <TabsContent value="mine">
        <Suspense fallback={<PendingEnergyRequests />}>
          <MyRequestsContent userId={currentUser.id} />
        </Suspense>
      </TabsContent>
      <TabsContent value="community">
        <Suspense fallback={<PendingEnergyRequests />}>
          <CommunityEnergyContent />
        </Suspense>
      </TabsContent>
    </Tabs>
  )
}

function EnergyBank() {
  return (
    <div className="flex flex-col gap-6">
      <PageHead
        eyebrow="Community support"
        title="Energy Bank"
        sub="Request support when the marketplace can't cover your needs."
        action={<RequestSupport />}
      />
      <EnergyBankContent />
    </div>
  )
}

export default EnergyBank
