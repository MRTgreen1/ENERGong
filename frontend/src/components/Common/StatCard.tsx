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
          {Icon && <Icon className="size-4" />}
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <span className={cn("text-2xl font-semibold", toneClasses[tone])}>
          {value}
        </span>
      </CardContent>
    </Card>
  )
}
