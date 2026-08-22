import { cn } from "@/lib/utils"
import { formatKwh } from "@/utils"

interface EnergyBalanceBarProps {
  generationKwh: number
  usageKwh: number
}

export function EnergyBalanceBar({
  generationKwh,
  usageKwh,
}: EnergyBalanceBarProps) {
  const max = Math.max(generationKwh, usageKwh, 1)

  return (
    <div className="flex flex-col gap-4">
      <BarRow
        label="Solar generation"
        value={generationKwh}
        max={max}
        barClassName="bg-success"
      />
      <BarRow
        label="Household usage"
        value={usageKwh}
        max={max}
        barClassName="bg-chart-4"
      />
    </div>
  )
}

interface BarRowProps {
  label: string
  value: number
  max: number
  barClassName: string
}

function BarRow({ label, value, max, barClassName }: BarRowProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{formatKwh(value)}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", barClassName)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
