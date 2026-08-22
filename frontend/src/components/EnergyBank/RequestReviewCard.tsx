import type { EnergyRequestPublic } from "@/client"
import { StatusBadge } from "@/components/Common/StatusBadge"
import { Card, CardContent } from "@/components/ui/card"
import { formatDate, formatKwh } from "@/utils"
import ReviewActions from "./ReviewActions"

interface RequestReviewCardProps {
  request: EnergyRequestPublic
}

export function RequestReviewCard({ request }: RequestReviewCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">
              Request #{request.id.slice(0, 8).toUpperCase()}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
              {formatKwh(request.amount_kwh)}
            </p>
          </div>
          <StatusBadge status={request.urgency} />
        </div>

        <p className="text-sm">{request.purpose}</p>
        <p className="text-xs text-muted-foreground">
          Requested {formatDate(request.created_at)}
        </p>

        <ReviewActions request={request} />
      </CardContent>
    </Card>
  )
}
