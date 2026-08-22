import { Star } from "lucide-react"

import type {
  CommunityPriorityReason,
  ListingCommunityPriority,
} from "@/client"

const reasonLabels: Record<CommunityPriorityReason, string> = {
  NO_ROOFTOP_SOLAR: "Buyer has no rooftop solar",
  ENERGY_DEFICIT: "Buyer currently has an energy deficit",
  LOCAL_POSTCODE: "Energy is available locally",
  COMMUNITY_SOURCE: "Source is a local peer or community battery",
}

const tierCopy = {
  HIGH: { icon: Star, label: "Strong match for local access" },
  MEDIUM: { icon: Star, label: "Good community match" },
} as const

interface CommunityPriorityBadgeProps {
  priority: ListingCommunityPriority | undefined
}

export function CommunityPriorityBadge({
  priority,
}: CommunityPriorityBadgeProps) {
  // STANDARD tier makes no special claim, so there's nothing to explain —
  // showing it on every card would be noise, not transparency.
  if (!priority || priority.tier === "STANDARD") return null

  const { icon: Icon, label } = tierCopy[priority.tier]

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/8 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
        Community Priority
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Icon className="size-3.5 fill-primary text-primary" />
        {label}
      </p>
      <ul className="mt-1.5 flex flex-col gap-0.5 text-xs text-muted-foreground">
        {priority.reasons.map((reason) => (
          <li key={reason}>{reasonLabels[reason]}</li>
        ))}
      </ul>
    </div>
  )
}
