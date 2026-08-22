import { Battery, MapPin } from "lucide-react"

import type { EnergyListingPublic } from "@/client"
import {
  EnergySourceIcon,
  SOURCE_META,
} from "@/components/Common/EnergySourceBadge"
import { TiltCard } from "@/components/Common/motion"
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
  const source = SOURCE_META[listing.peer_type]

  return (
    <TiltCard className="p-5">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <EnergySourceIcon peerType={listing.peer_type} />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold">
                {listing.isOwnListing
                  ? "Your listing"
                  : `Peer #${listing.id.slice(0, 4)}`}
              </span>
              <span className={`text-xs font-bold ${source.text}`}>
                {source.label}
              </span>
            </div>
          </div>
        </div>

        {listing.peer_type === "BATTERY" && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Battery className="size-3" />
            Stored local energy, shared from a community battery
          </span>
        )}

        <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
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

        <div className="flex items-end justify-between rounded-2xl bg-muted/60 px-4 py-3">
          <div>
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {formatKwh(listing.remaining_kwh)}
            </p>
            <p className="text-[11px] text-muted-foreground">available</p>
          </div>
          <div className="text-right">
            <p className="font-display text-xl font-extrabold tabular-nums text-primary">
              {formatPrice(listing.price_per_kwh)}
            </p>
            <p className="text-[11px] text-muted-foreground">per kWh</p>
          </div>
        </div>

        <div className="flex justify-end">
          <ListingActions
            listing={listing}
            isOwnListing={listing.isOwnListing}
            onBuy={() => onBuy(listing)}
          />
        </div>
      </div>
    </TiltCard>
  )
}
