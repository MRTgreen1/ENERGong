import { useQuery } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"

import type { TransactionPublic } from "@/client"
import { MarketplaceService } from "@/client"
import { DetailRow } from "@/components/Common/DetailRow"
import { EnergySourceBadge } from "@/components/Common/EnergySourceBadge"
import { StatusBadge } from "@/components/Common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import useAuth from "@/hooks/useAuth"
import { formatDate, formatKwh, formatPrice } from "@/utils"

interface TransactionDetailSheetProps {
  transaction: TransactionPublic | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TransactionDetailSheet({
  transaction,
  open,
  onOpenChange,
}: TransactionDetailSheetProps) {
  const { user: currentUser } = useAuth()

  const { data: listing } = useQuery({
    queryKey: ["listing", transaction?.listing_id],
    queryFn: () =>
      MarketplaceService.readListing({
        listingId: transaction?.listing_id as string,
      }),
    enabled: open && !!transaction?.listing_id,
  })

  if (!transaction) return null

  const isPeerTrade = transaction.transaction_type === "PEER_TRADE"
  const isBuyer = currentUser?.id === transaction.buyer_id
  const isSeller = currentUser?.id === transaction.seller_id

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Transaction details</SheetTitle>
          <SheetDescription>
            A notional credit record — EnerGong doesn't route physical
            electricity.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4 pb-4">
          <div className="flex items-center justify-between">
            <Badge
              variant="outline"
              className={
                isPeerTrade
                  ? "border-transparent bg-primary/12 font-bold text-primary"
                  : "border-transparent bg-solar/15 font-bold text-solar"
              }
            >
              {isPeerTrade ? "Peer trade" : "Grid sale"}
            </Badge>
            <StatusBadge status={transaction.status ?? "PENDING"} />
          </div>

          {isPeerTrade && (
            <div className="flex items-center justify-center gap-4 rounded-2xl border border-border bg-muted/40 p-4">
              <div className="flex flex-col items-center gap-1.5 text-center">
                {listing ? (
                  <EnergySourceBadge peerType={listing.peer_type} />
                ) : (
                  <Badge variant="outline">Source</Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {isSeller ? "You" : "Seller"}
                </span>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex flex-col items-center gap-1.5 text-center">
                <Badge variant="outline">Buyer</Badge>
                <span className="text-xs text-muted-foreground">
                  {isBuyer ? "You" : "Buyer"}
                </span>
              </div>
            </div>
          )}

          <div className="grid gap-2 text-sm">
            <DetailRow
              label="Amount"
              value={formatKwh(transaction.amount_kwh)}
            />
            <DetailRow
              label="Price / kWh"
              value={formatPrice(transaction.price_per_kwh)}
            />
            <DetailRow
              label="Energy cost"
              value={formatPrice(transaction.energy_cost)}
            />
            <DetailRow
              label="Network fee"
              value={formatPrice(transaction.network_fee)}
            />
            <DetailRow
              label="Total"
              value={formatPrice(transaction.total)}
              emphasis
            />
            <Separator className="my-1" />
            <DetailRow
              label="Seller"
              value={!isPeerTrade ? "Grid" : isSeller ? "You" : "Peer"}
            />
            <DetailRow label="Buyer" value={isBuyer ? "You" : "Peer"} />
            <DetailRow
              label="Timestamp"
              value={formatDate(transaction.created_at)}
            />
            <DetailRow
              label="Trade ID"
              value={transaction.id.slice(0, 8).toUpperCase()}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
