import { useQuery } from "@tanstack/react-query"
import { MapPin } from "lucide-react"

import { CommunityService, ProfileService } from "@/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function formatMwh(value: string | number): string {
  return `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 })} MWh`
}

export function LocalEnergyContext() {
  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => ProfileService.readMyProfile(),
  })

  const postcode = profile?.postcode

  const { data: context } = useQuery({
    queryKey: ["postcode-energy-context", postcode],
    queryFn: () =>
      CommunityService.readPostcode({ postcode: postcode as string }),
    enabled: !!postcode,
    retry: false,
  })

  // No profile/postcode yet, or that postcode isn't in the imported
  // dataset — say nothing rather than showing an error for either case.
  if (!context) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="size-4 text-primary" />
          Local Energy Context
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Postcode {context.postcode}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Annual electricity consumption
            </p>
            <p className="text-2xl font-semibold">
              {formatMwh(context.total_mwh)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Customers
            </p>
            <p className="text-2xl font-semibold">
              {Number(context.total_customers).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Domestic</p>
            <p className="font-medium">{formatMwh(context.domestic_mwh)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Commercial</p>
            <p className="font-medium">{formatMwh(context.commercial_mwh)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Industrial</p>
            <p className="font-medium">{formatMwh(context.industrial_mwh)}</p>
          </div>
        </div>

        <p className="border-t pt-3 text-xs text-muted-foreground">
          {context.period} community energy data — aggregate council figures for
          your postcode, not your live usage.
        </p>
      </CardContent>
    </Card>
  )
}
