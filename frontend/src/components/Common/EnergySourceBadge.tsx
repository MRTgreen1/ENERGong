import type { LucideIcon } from "lucide-react"
import { Battery, Building2, Factory, House } from "lucide-react"

import type { PeerType } from "@/client"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const SOURCE_META: Record<PeerType, { label: string; icon: LucideIcon }> = {
  RESIDENTIAL: { label: "Residential", icon: House },
  COMMERCIAL: { label: "Commercial", icon: Building2 },
  INDUSTRIAL: { label: "Industrial", icon: Factory },
  BATTERY: { label: "Battery storage", icon: Battery },
}

interface EnergySourceBadgeProps {
  peerType: PeerType
  className?: string
}

export function EnergySourceBadge({
  peerType,
  className,
}: EnergySourceBadgeProps) {
  const { label, icon: Icon } = SOURCE_META[peerType]

  return (
    <Badge variant="outline" className={cn("gap-1.5", className)}>
      <Icon className="size-3" />
      {label}
    </Badge>
  )
}
