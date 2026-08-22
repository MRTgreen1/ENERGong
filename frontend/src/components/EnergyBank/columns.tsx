import type { ColumnDef } from "@tanstack/react-table"

import type { EnergyRequestPublic } from "@/client"
import { StatusBadge } from "@/components/Common/StatusBadge"
import { formatDate, formatKwh } from "@/utils"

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
    cell: ({ row }) => <StatusBadge status={row.original.urgency} />,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <StatusBadge status={row.original.status ?? "PENDING"} />
        {row.original.rejection_reason && (
          <span className="text-xs text-muted-foreground">
            {row.original.rejection_reason}
          </span>
        )}
      </div>
    ),
  },
]
