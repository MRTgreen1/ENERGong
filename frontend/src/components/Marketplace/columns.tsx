import type { ColumnDef } from "@tanstack/react-table"

import type { EnergyListingPublic } from "@/client"
import { Badge } from "@/components/ui/badge"
import { formatKwh, formatPrice } from "@/utils"
import ListingActions from "./ListingActions"

export type ListingTableData = EnergyListingPublic & {
  isOwnListing: boolean
}

const peerTypeLabel = (peerType: string) =>
  peerType.charAt(0) + peerType.slice(1).toLowerCase()

export const columns: ColumnDef<ListingTableData>[] = [
  {
    accessorKey: "peer_type",
    header: "Peer type",
    cell: ({ row }) => (
      <Badge variant="secondary">{peerTypeLabel(row.original.peer_type)}</Badge>
    ),
  },
  {
    accessorKey: "postcode",
    header: "Postcode",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.postcode}</span>
    ),
  },
  {
    accessorKey: "remaining_kwh",
    header: "Available",
    cell: ({ row }) => formatKwh(row.original.remaining_kwh),
  },
  {
    accessorKey: "price_per_kwh",
    header: "Price / kWh",
    cell: ({ row }) => formatPrice(row.original.price_per_kwh),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <ListingActions
          listing={row.original}
          isOwnListing={row.original.isOwnListing}
        />
      </div>
    ),
  },
]
