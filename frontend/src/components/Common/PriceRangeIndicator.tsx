import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, CheckCircle2 } from "lucide-react"

import { PricingService } from "@/client"
import { cn } from "@/lib/utils"
import { formatPrice } from "@/utils"

interface PriceRangeIndicatorProps {
  price: number
  className?: string
}

export function PriceRangeIndicator({
  price,
  className,
}: PriceRangeIndicatorProps) {
  const { data: band } = useQuery({
    queryKey: ["pricing-band"],
    queryFn: () => PricingService.readPriceBand(),
  })
  const { data: reference } = useQuery({
    queryKey: ["pricing-reference"],
    queryFn: () => PricingService.readReferencePrice(),
  })

  if (!band || !reference) return null

  const minimum = Number(band.minimum_price_per_kwh)
  const maximum = Number(band.maximum_price_per_kwh)
  const withinRange = price > 0 && price >= minimum && price <= maximum

  return (
    <div className={cn("rounded-md border bg-muted/30 p-3 text-sm", className)}>
      <div className="flex items-center justify-between text-muted-foreground">
        <span>Reference price</span>
        <span className="font-medium text-foreground">
          {formatPrice(reference.reference_price_per_kwh)} / kWh
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between text-muted-foreground">
        <span>Allowed range</span>
        <span className="font-medium text-foreground">
          {formatPrice(minimum)} – {formatPrice(maximum)}
        </span>
      </div>
      {price > 0 && (
        <output
          className={cn(
            "mt-2 flex items-center gap-1.5 font-medium",
            withinRange ? "text-success" : "text-warning",
          )}
        >
          {withinRange ? (
            <CheckCircle2 className="size-4" />
          ) : (
            <AlertTriangle className="size-4" />
          )}
          {withinRange
            ? "Price within allowed range"
            : "Price exceeds allowed range"}
        </output>
      )}
    </div>
  )
}
