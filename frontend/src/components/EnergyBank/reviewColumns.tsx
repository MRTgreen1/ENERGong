import type { ColumnDef } from "@tanstack/react-table"

import type { EnergyRequestPublic } from "@/client"
import { Badge } from "@/components/ui/badge"
import { formatDate, formatKwh } from "@/utils"
import ReviewActions from "./ReviewActions"

const urgencyLabel = (urgency: string) =>
  urgency.charAt(0) + urgency.slice(1).toLowerCase()

export const reviewColumns: ColumnDef<EnergyRequestPublic>[] = [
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
    accessorKey: "purpose",
    header: "Purpose",
    cell: ({ row }) => row.original.purpose,
  },
  {
    accessorKey: "amount_kwh",
    header: "Amount",
    cell: ({ row }) => formatKwh(row.original.amount_kwh),
  },
  {
    accessorKey: "urgency",
    header: "Urgency",
    cell: ({ row }) => (
      <Badge
        variant={row.original.urgency === "HIGH" ? "destructive" : "secondary"}
      >
        {urgencyLabel(row.original.urgency)}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <ReviewActions request={row.original} />,
  },
]
