import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { PackageSearch } from "lucide-react"
import { Suspense, useMemo, useState } from "react"

import { MarketplaceService } from "@/client"
import { PageHead } from "@/components/Common/PageHead"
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
import { useMarketplacePriority } from "@/components/Marketplace/useMarketplacePriority"
import PendingListings from "@/components/Pending/PendingListings"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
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
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed py-16 text-center">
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
  const [prioritizeCommunityAccess, setPrioritizeCommunityAccess] =
    useState(false)
  const { data: priorities } = useMarketplacePriority()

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

  // Priority is the primary sort key and price the tiebreaker — price is
  // never made irrelevant, just secondary while this is switched on.
  const sorted = useMemo(() => {
    if (!prioritizeCommunityAccess || !priorities) return filtered
    const scoreByListing = new Map(
      priorities.map((p) => [p.listing_id, p.score]),
    )
    return [...filtered].sort((a, b) => {
      const scoreDiff =
        (scoreByListing.get(b.id) ?? 0) - (scoreByListing.get(a.id) ?? 0)
      if (scoreDiff !== 0) return scoreDiff
      return Number(a.price_per_kwh) - Number(b.price_per_kwh)
    })
  }, [filtered, prioritizeCommunityAccess, priorities])

  return (
    <div className="flex flex-col gap-4">
      <ListingFilters value={filters} onChange={setFilters} />

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Checkbox
            id="prioritize-community-access"
            checked={prioritizeCommunityAccess}
            onCheckedChange={(checked) =>
              setPrioritizeCommunityAccess(checked === true)
            }
          />
          <Label htmlFor="prioritize-community-access" className="font-normal">
            Prioritise community access
          </Label>
        </div>
        <p className="pl-6 text-xs text-muted-foreground">
          Ranks listings using EnerGong Community Priority — a prototype
          mechanism (not an official Wollongong Council metric) for improving
          access for buyers without their own solar. Price stays visible either
          way.
        </p>
      </div>

      {sorted.length === 0 ? (
        <EmptyMarketplace filtered={tableData.length > 0} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((listing) => (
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
      <PageHead
        eyebrow="Community exchange"
        title={
          <>
            Energy <span className="text-gradient-solar">Marketplace</span>
          </>
        }
        sub="Buy surplus energy from peers, or list your own for sale."
        action={<CreateListing />}
      />
      <Suspense fallback={<PendingListings />}>
        <ListingsContent />
      </Suspense>
    </div>
  )
}

export default Marketplace
