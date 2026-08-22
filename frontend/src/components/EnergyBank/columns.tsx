import type { ColumnDef } from "@tanstack/react-table"

import type { EnergyRequestPublic } from "@/client"
import { Badge } from "@/components/ui/badge"
import { formatDate, formatKwh } from "@/utils"

const urgencyLabel = (urgency: string) =>
  urgency.charAt(0) + urgency.slice(1).toLowerCase()

export const columns: ColumnDef<EnergyRequestPublic>[] = [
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
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <Badge
          variant={
            row.original.status === "APPROVED"
              ? "default"
              : row.original.status === "REJECTED"
                ? "destructive"
                : "secondary"
          }
        >
          {row.original.status}
        </Badge>
        {row.original.rejection_reason && (
          <span className="text-xs text-muted-foreground">
            {row.original.rejection_reason}
          </span>
        )}
      </div>
    ),
  },
]
