import type { LucideIcon } from "lucide-react"
import { Battery, Building2, Factory, Sun } from "lucide-react"

import type { PeerType } from "@/client"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// Shared source→visual mapping so listings, transactions and badges all
// distinguish SOLAR/COMMERCIAL/INDUSTRIAL/BATTERY the same way everywhere.
export const SOURCE_META: Record<
  PeerType,
  { label: string; icon: LucideIcon; chip: string; text: string }
> = {
  RESIDENTIAL: {
    label: "Solar",
    icon: Sun,
    chip: "bg-primary/12",
    text: "text-primary",
  },
  COMMERCIAL: {
    label: "Commercial",
    icon: Building2,
    chip: "bg-grid/15",
    text: "text-grid",
  },
  INDUSTRIAL: {
    label: "Industrial",
    icon: Factory,
    chip: "bg-accent",
    text: "text-accent-foreground",
  },
  BATTERY: {
    label: "Battery storage",
    icon: Battery,
    chip: "bg-solar/15",
    text: "text-solar",
  },
}

interface EnergySourceBadgeProps {
  peerType: PeerType
  className?: string
}

export function EnergySourceBadge({
  peerType,
  className,
}: EnergySourceBadgeProps) {
  const { label, icon: Icon, chip, text } = SOURCE_META[peerType]

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border-transparent font-bold",
        chip,
        text,
        className,
      )}
    >
      <Icon className="size-3" />
      {label}
    </Badge>
  )
}

/** Round icon chip for source type — used where a badge would be too heavy (listing cards, list rows). */
export function EnergySourceIcon({
  peerType,
  className,
}: EnergySourceBadgeProps) {
  const { icon: Icon, chip, text } = SOURCE_META[peerType]
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        chip,
        text,
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  )
}
