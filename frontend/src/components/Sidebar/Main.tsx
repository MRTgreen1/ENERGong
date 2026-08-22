import { Link as RouterLink, useRouterState } from "@tanstack/react-router"
import type { LucideIcon } from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

export type Item = {
  icon: LucideIcon
  title: string
  path: string
}

interface MainProps {
  items: Item[]
}

export function Main({ items }: MainProps) {
  const { isMobile, setOpenMobile } = useSidebar()
  const router = useRouterState()
  const currentPath = router.location.pathname

  const handleMenuClick = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu className="gap-1">
          {items.map((item) => {
            const isActive = currentPath === item.path

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={isActive}
                  size="lg"
                  asChild
                >
                  <RouterLink to={item.path} onClick={handleMenuClick}>
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-md",
                        isActive && "bg-sidebar-primary/15",
                      )}
                    >
                      <item.icon
                        className={cn(
                          "size-4",
                          isActive
                            ? "text-sidebar-primary"
                            : "text-sidebar-foreground",
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        !isActive && "text-sidebar-foreground font-normal",
                      )}
                    >
                      {item.title}
                    </span>
                    {isActive && (
                      <span className="ml-auto size-1.5 shrink-0 rounded-full bg-sidebar-primary group-data-[collapsible=icon]:hidden" />
                    )}
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
