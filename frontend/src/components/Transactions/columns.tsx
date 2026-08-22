import type { ColumnDef } from "@tanstack/react-table"

import type { TransactionPublic } from "@/client"
import { StatusBadge } from "@/components/Common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { formatDate, formatKwh, formatPrice } from "@/utils"

export const columns: ColumnDef<TransactionPublic>[] = [
  {
    accessorKey: "created_at",
    header: "Date",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatDate(row.original.created_at)}
      </span>
    ),
  },
  {
    accessorKey: "transaction_type",
    header: "Type",
    cell: ({ row }) => {
      const isPeerTrade = row.original.transaction_type === "PEER_TRADE"
      return (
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
      )
    },
  },
  {
    accessorKey: "amount_kwh",
    header: "Amount",
    cell: ({ row }) => formatKwh(row.original.amount_kwh),
  },
  {
    accessorKey: "price_per_kwh",
    header: "Price / kWh",
    cell: ({ row }) => formatPrice(row.original.price_per_kwh),
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => formatPrice(row.original.total),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge status={row.original.status ?? "PENDING"} />
    ),
  },
]
