import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { TransactionsService, UsersService } from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import PendingTransactions from "@/components/Pending/PendingTransactions"
import { columns } from "@/components/Transactions/columns"

export const Route = createFileRoute("/_layout/transactions")({
  component: Transactions,
  head: () => ({
    meta: [{ title: "Transactions - ENERGong" }],
  }),
})

function TransactionsTableContent() {
  const { data: currentUser } = useSuspenseQuery({
    queryFn: UsersService.readUserMe,
    queryKey: ["currentUser"],
  })
  const { data: transactions } = useSuspenseQuery({
    queryFn: () =>
      TransactionsService.readUserTransactions({
        userId: currentUser.id,
        skip: 0,
        limit: 100,
      }),
    queryKey: ["transactions", currentUser.id],
  })

  return <DataTable columns={columns} data={transactions} />
}

function TransactionsTable() {
  return (
    <Suspense fallback={<PendingTransactions />}>
      <TransactionsTableContent />
    </Suspense>
  )
}

function Transactions() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-muted-foreground">
          Your full history of trades and grid sales
        </p>
      </div>
      <TransactionsTable />
    </div>
  )
}

export default Transactions
