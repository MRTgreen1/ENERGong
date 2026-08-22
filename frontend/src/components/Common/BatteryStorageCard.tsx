import { BatteryCharging } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatKwh } from "@/utils"

interface BatteryStorageCardProps {
  storedKwh: number
  listedKwh: number
}

export function BatteryStorageCard({
  storedKwh,
  listedKwh,
}: BatteryStorageCardProps) {
  const pct = storedKwh > 0 ? Math.min(100, (listedKwh / storedKwh) * 100) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <BatteryCharging className="size-3.5" />
          </span>
          Battery storage
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <span className="font-display text-2xl font-extrabold tabular-nums">
            {formatKwh(storedKwh)}
          </span>
          <span className="ml-1 text-sm text-muted-foreground">available</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-success"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {formatKwh(listedKwh)} currently listed
        </p>
      </CardContent>
    </Card>
  )
}
