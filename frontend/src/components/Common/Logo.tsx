import { Link } from "@tanstack/react-router"
import { Zap } from "lucide-react"

import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
}

const SIZES = {
  full: { icon: "size-9", text: "text-2xl", gap: "gap-2.5" },
  icon: { icon: "size-8", text: "", gap: "" },
  responsive: { icon: "size-7", text: "text-lg", gap: "gap-2" },
} as const

export function Logo({
  variant = "full",
  className,
  asLink = true,
}: LogoProps) {
  const sizes = SIZES[variant]

  const mark = (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        sizes.icon,
      )}
    >
      <Zap className="size-[55%]" fill="currentColor" strokeWidth={1.5} />
    </span>
  )

  const content =
    variant === "icon" ? (
      <span className={cn("inline-flex", className)}>{mark}</span>
    ) : (
      <span className={cn("inline-flex items-center", sizes.gap, className)}>
        {mark}
        <span
          className={cn(
            "font-bold tracking-tight",
            sizes.text,
            variant === "responsive" && "group-data-[collapsible=icon]:hidden",
          )}
        >
          EnerGong
        </span>
      </span>
    )

  if (!asLink) {
    return content
  }

  return <Link to="/">{content}</Link>
}
