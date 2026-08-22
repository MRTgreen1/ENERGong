import type { VariantProps } from "class-variance-authority"
import { Badge, type badgeVariants } from "@/components/ui/badge"

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"]

const STATUS_STYLES: Record<string, { label: string; variant: BadgeVariant }> =
  {
    ACTIVE: { label: "Active", variant: "success" },
    PARTIALLY_FILLED: { label: "Partially filled", variant: "secondary" },
    SOLD: { label: "Sold", variant: "secondary" },
    CANCELLED: { label: "Cancelled", variant: "outline" },
    PENDING: { label: "Pending", variant: "warning" },
    COMPLETED: { label: "Completed", variant: "success" },
    FAILED: { label: "Failed", variant: "destructive" },
    APPROVED: { label: "Approved", variant: "success" },
    REJECTED: { label: "Rejected", variant: "destructive" },
    LOW: { label: "Low", variant: "outline" },
    MEDIUM: { label: "Medium", variant: "warning" },
    HIGH: { label: "High", variant: "destructive" },
  }

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? {
    label: status,
    variant: "secondary" as const,
  }

  return (
    <Badge variant={style.variant} className={className}>
      {style.label}
    </Badge>
  )
}
