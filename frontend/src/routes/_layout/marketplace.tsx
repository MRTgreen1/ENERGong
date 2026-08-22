import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { PackageSearch } from "lucide-react"
import { Suspense, useMemo, useState } from "react"

import { MarketplaceService } from "@/client"
import BuyListingDialog from "@/components/Marketplace/BuyListingDialog"
import CreateListing from "@/components/Marketplace/CreateListing"
import {
  ListingCard,
  type ListingCardData,
} from "@/components/Marketplace/ListingCard"
import {
  defaultListingFilters,
  ListingFilters,
  type ListingFiltersState,
} from "@/components/Marketplace/ListingFilters"
import PendingListings from "@/components/Pending/PendingListings"
import { Button } from "@/components/ui/button"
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

function EmptyMarketplace({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center">
      <PackageSearch className="size-10 text-muted-foreground" />
      <div>
        <p className="font-medium">
          {filtered
            ? "No listings match your filters."
            : "No local energy is currently available."}
        </p>
        <p className="text-sm text-muted-foreground">
          Check back soon, or ask the Energy Bank for support.
        </p>
      </div>
      <Button asChild>
        <Link to="/energy-bank">Request Energy Bank Support</Link>
      </Button>
    </div>
  )
}

function ListingsContent() {
  const { user: currentUser } = useAuth()
  const { data: listings } = useSuspenseQuery(getListingsQueryOptions())
  const [filters, setFilters] = useState<ListingFiltersState>(
    defaultListingFilters,
  )
  const [buyListing, setBuyListing] = useState<ListingCardData | null>(null)

  const tableData: ListingCardData[] = listings.map((listing) => ({
    ...listing,
    isOwnListing: currentUser?.id === listing.seller_id,
  }))

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase()
    const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null
    const minAmount = filters.minAmount ? Number(filters.minAmount) : null

    return tableData.filter((listing) => {
      if (search && !listing.postcode.toLowerCase().includes(search)) {
        return false
      }
      if (
        filters.peerType !== "ALL" &&
        listing.peer_type !== filters.peerType
      ) {
        return false
      }
      if (maxPrice != null && Number(listing.price_per_kwh) > maxPrice) {
        return false
      }
      if (minAmount != null && Number(listing.remaining_kwh) < minAmount) {
        return false
      }
      return true
    })
  }, [tableData, filters])

  return (
    <div className="flex flex-col gap-4">
      <ListingFilters value={filters} onChange={setFilters} />

      {filtered.length === 0 ? (
        <EmptyMarketplace filtered={tableData.length > 0} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onBuy={setBuyListing}
            />
          ))}
        </div>
      )}

      {buyListing && (
        <BuyListingDialog
          listing={buyListing}
          open
          onOpenChange={(open) => !open && setBuyListing(null)}
        />
      )}
    </div>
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
      <Suspense fallback={<PendingListings />}>
        <ListingsContent />
      </Suspense>
    </div>
  )
}

export default Marketplace
