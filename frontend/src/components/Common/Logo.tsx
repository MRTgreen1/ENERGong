import { Link } from "@tanstack/react-router"
import { Zap } from "lucide-react"

import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
}

const IMAGE_HEIGHTS = {
  full: "h-10",
  responsive: "h-8",
} as const

export function Logo({
  variant = "full",
  className,
  asLink = true,
}: LogoProps) {
  const content =
    variant === "icon" ? (
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
          className,
        )}
      >
        <Zap className="size-[55%]" fill="currentColor" strokeWidth={1.5} />
      </span>
    ) : (
      <img
        src="/energong-logo.png"
        alt="EnerGong"
        className={cn(
          "w-auto object-contain",
          IMAGE_HEIGHTS[variant],
          variant === "responsive" && "group-data-[collapsible=icon]:hidden",
          className,
        )}
        loading="eager"
      />
    )

  if (!asLink) {
    return content
  }

  return <Link to="/">{content}</Link>
}
