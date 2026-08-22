import { Battery, MapPin } from "lucide-react"

import type { EnergyListingPublic } from "@/client"
import { EnergySourceBadge } from "@/components/Common/EnergySourceBadge"
import { Card, CardContent } from "@/components/ui/card"
import { useLocalContextLabel } from "@/hooks/useLocalContextLabel"
import { formatKwh, formatPrice } from "@/utils"
import { CommunityPriorityBadge } from "./CommunityPriorityBadge"
import ListingActions from "./ListingActions"
import { useMarketplacePriority } from "./useMarketplacePriority"

export type ListingCardData = EnergyListingPublic & {
  isOwnListing: boolean
}

interface ListingCardProps {
  listing: ListingCardData
  onBuy: (listing: ListingCardData) => void
}

export function ListingCard({ listing, onBuy }: ListingCardProps) {
  const localContextLabel = useLocalContextLabel(listing.postcode)
  const { data: priorities } = useMarketplacePriority()
  const priority = priorities?.find((p) => p.listing_id === listing.id)

  return (
    <Card className="transition-colors hover:border-primary/40">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <span className="font-medium">
              {listing.isOwnListing
                ? "Your listing"
                : `Peer #${listing.id.slice(0, 4)}`}
            </span>
            <EnergySourceBadge peerType={listing.peer_type} />
            {listing.peer_type === "BATTERY" && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Battery className="size-3" />
                Stored local energy, shared from a community battery
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <MapPin className="size-4 text-primary" />
          Local energy &middot; {listing.postcode}
        </div>

        {localContextLabel && (
          <p className="text-xs text-muted-foreground">
            {localContextLabel.label}
            {localContextLabel.period
              ? ` — ${localContextLabel.period} council data`
              : null}
          </p>
        )}

        <CommunityPriorityBadge priority={priority} />

        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl font-semibold tabular-nums">
              {formatKwh(listing.remaining_kwh)}
            </p>
            <p className="text-xs text-muted-foreground">available</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold tabular-nums">
              {formatPrice(listing.price_per_kwh)}
            </p>
            <p className="text-xs text-muted-foreground">per kWh</p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <ListingActions
            listing={listing}
            isOwnListing={listing.isOwnListing}
            onBuy={() => onBuy(listing)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
