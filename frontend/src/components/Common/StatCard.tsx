import type { LucideIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string
  icon?: LucideIcon
  tone?: "default" | "positive" | "warning"
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-foreground",
  positive: "text-success",
  warning: "text-warning",
}

const toneChipClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "bg-primary/12 text-primary",
  positive: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: StatCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          {Icon && (
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full",
                toneChipClasses[tone],
              )}
            >
              <Icon className="size-3.5" />
            </span>
          )}
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <span
          className={cn(
            "font-display text-2xl font-extrabold tabular-nums",
            toneClasses[tone],
          )}
        >
          {value}
        </span>
      </CardContent>
    </Card>
  )
}
