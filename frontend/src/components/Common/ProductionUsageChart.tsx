import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { EnergyReadingPublic } from "@/client"

// Tokens from index.css — primary (violet) for solar production, solar
// (warm accent) for household usage, matching the EnerGong design system's
// energy-chart color language across the app.
const SOLAR_COLOR = "var(--primary)"
const USAGE_COLOR = "var(--solar)"

interface ProductionUsageChartProps {
  readings: EnergyReadingPublic[]
}

interface ChartPoint {
  time: string
  production: number
  usage: number
}

// Readings are hour-of-day samples generated in UTC (see the solar curve in
// backend/app/initial_data.py) — formatting in the viewer's local timezone
// would shift "peaks at midday" off midday for anyone not in UTC+0, and can
// even reorder the displayed ticks. Display the UTC hour-of-day as-is.
function toChartData(readings: EnergyReadingPublic[]): ChartPoint[] {
  return readings.map((reading) => ({
    time: new Date(reading.timestamp).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }),
    production: Number(reading.generation_kwh),
    usage: Number(reading.usage_kwh),
  }))
}

function formatSubtitle(readings: EnergyReadingPublic[]): string {
  if (readings.length === 0) return ""
  const date = new Date(readings[0].timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
  return `${date} · every 30 min (kWh)`
}

interface TooltipRow {
  color: string
  name: string
  value: number
}

function ChartTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean
  label?: string
  payload?: { color?: string; name?: string; value?: number }[]
}) {
  if (!active || !payload?.length) return null

  const rows: TooltipRow[] = payload.map((entry) => ({
    color: entry.color ?? "currentColor",
    name: entry.name ?? "",
    value: entry.value ?? 0,
  }))

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-[var(--shadow-lift)]">
      <p className="mb-1.5 font-medium text-popover-foreground">{label}</p>
      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <div key={row.name} className="flex items-center gap-2">
            <span
              className="h-0.5 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: row.color }}
            />
            <span className="font-semibold tabular-nums text-popover-foreground">
              {row.value.toFixed(2)} kWh
            </span>
            <span className="text-muted-foreground">{row.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ProductionUsageChart({ readings }: ProductionUsageChartProps) {
  if (readings.length === 0) {
    return (
      <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No energy history yet.
      </p>
    )
  }

  const data = toChartData(readings)
  const subtitle = formatSubtitle(readings)

  return (
    <div className="flex flex-col gap-2">
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="solarFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SOLAR_COLOR} stopOpacity={0.18} />
                <stop
                  offset="100%"
                  stopColor={SOLAR_COLOR}
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="time"
              stroke="var(--muted-foreground)"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            />
            <Legend
              iconType="plainline"
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value) => (
                <span className="text-muted-foreground">{value}</span>
              )}
            />
            <Area
              type="monotone"
              dataKey="production"
              name="Solar production"
              stroke={SOLAR_COLOR}
              strokeWidth={2}
              fill="url(#solarFill)"
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="usage"
              name="Household usage"
              stroke={USAGE_COLOR}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
