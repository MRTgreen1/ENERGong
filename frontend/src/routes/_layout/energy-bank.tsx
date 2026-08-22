import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { EnergyBankService, NgoService, UsersService } from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import { columns } from "@/components/EnergyBank/columns"
import RequestSupport from "@/components/EnergyBank/RequestSupport"
import { reviewColumns } from "@/components/EnergyBank/reviewColumns"
import PendingEnergyRequests from "@/components/Pending/PendingEnergyRequests"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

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

  return <DataTable columns={columns} data={requests} />
}

function ReviewQueueContent() {
  const { data: requests } = useSuspenseQuery({
    queryFn: () => NgoService.listPendingRequests(),
    queryKey: ["energy-bank-review-queue"],
  })

  return <DataTable columns={reviewColumns} data={requests} />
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
    <Tabs defaultValue="mine">
      <TabsList>
        <TabsTrigger value="mine">My requests</TabsTrigger>
        <TabsTrigger value="queue">Review queue</TabsTrigger>
      </TabsList>
      <TabsContent value="mine">
        <Suspense fallback={<PendingEnergyRequests />}>
          <MyRequestsContent userId={currentUser.id} />
        </Suspense>
      </TabsContent>
      <TabsContent value="queue">
        <Suspense fallback={<PendingEnergyRequests />}>
          <ReviewQueueContent />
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
          <h1 className="text-2xl font-bold tracking-tight">Energy Bank</h1>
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
