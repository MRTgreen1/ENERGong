import { Plus, TrendingUp } from "lucide-react"

import CreateListing from "@/components/Marketplace/CreateListing"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatKwh } from "@/utils"

interface AvailableToTradeCardProps {
  availableKwh: number
  surplusKwh: number
  listingsCount: number
}

export function AvailableToTradeCard({
  availableKwh,
  surplusKwh,
  listingsCount,
}: AvailableToTradeCardProps) {
  const pct =
    surplusKwh > 0 ? Math.min(100, (availableKwh / surplusKwh) * 100) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <TrendingUp className="size-3.5" />
          </span>
          Available to trade
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <span className="font-display text-2xl font-extrabold tabular-nums text-success">
            {formatKwh(availableKwh)}
          </span>
          <span className="ml-1 text-sm text-muted-foreground">
            ready to list
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-success"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {listingsCount > 0
            ? `${listingsCount} active listing${listingsCount === 1 ? "" : "s"} already live`
            : "No active listings yet"}
        </p>
        <CreateListing
          trigger={
            <Button
              size="sm"
              variant="outline"
              disabled={availableKwh <= 0}
              className="mt-1 w-full"
            >
              <Plus className="mr-1 size-3.5" />
              List surplus
            </Button>
          }
        />
      </CardContent>
    </Card>
  )
}
