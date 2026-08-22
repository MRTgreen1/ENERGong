import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Landmark } from "lucide-react"
import { Suspense } from "react"

import { EnergyBankService, NgoService, UsersService } from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import { StatCard } from "@/components/Common/StatCard"
import { columns } from "@/components/EnergyBank/columns"
import { RequestReviewCard } from "@/components/EnergyBank/RequestReviewCard"
import RequestSupport from "@/components/EnergyBank/RequestSupport"
import PendingEnergyRequests from "@/components/Pending/PendingEnergyRequests"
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
      <p className="rounded-lg border border-dashed py-16 text-center text-sm text-muted-foreground">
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
        <p className="rounded-lg border border-dashed py-16 text-center text-sm text-muted-foreground">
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
    </Tabs>
  )
}

function EnergyBank() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Landmark className="size-6 text-primary" />
            Energy Bank
          </h1>
          <p className="text-muted-foreground">
            Request support when the marketplace can't cover your needs
          </p>
        </div>
        <RequestSupport />
      </div>
      <EnergyBankContent />
    </div>
  )
}

export default EnergyBank
