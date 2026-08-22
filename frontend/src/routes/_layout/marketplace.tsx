import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { MarketplaceService } from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import CreateListing from "@/components/Marketplace/CreateListing"
import {
  columns,
  type ListingTableData,
} from "@/components/Marketplace/columns"
import PendingListings from "@/components/Pending/PendingListings"
import useAuth from "@/hooks/useAuth"

function getListingsQueryOptions() {
  return {
    queryFn: () => MarketplaceService.listListings({ skip: 0, limit: 100 }),
    queryKey: ["marketplace-listings"],
  }
}

export const Route = createFileRoute("/_layout/marketplace")({
  component: Marketplace,
  head: () => ({
    meta: [{ title: "Marketplace - ENERGong" }],
  }),
})

function ListingsTableContent() {
  const { user: currentUser } = useAuth()
  const { data: listings } = useSuspenseQuery(getListingsQueryOptions())

  const tableData: ListingTableData[] = listings.map((listing) => ({
    ...listing,
    isOwnListing: currentUser?.id === listing.seller_id,
  }))

  return <DataTable columns={columns} data={tableData} />
}

function ListingsTable() {
  return (
    <Suspense fallback={<PendingListings />}>
      <ListingsTableContent />
    </Suspense>
  )
}

function Marketplace() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Marketplace</h1>
          <p className="text-muted-foreground">
            Buy surplus energy from peers, or list your own for sale
          </p>
        </div>
        <CreateListing />
      </div>
      <ListingsTable />
    </div>
  )
}

export default Marketplace
