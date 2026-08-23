import { Link as RouterLink } from "@tanstack/react-router"
import {
  Landmark,
  LayoutGrid,
  Map as MapIcon,
  Receipt,
  ShoppingCart,
  Users,
  Zap,
} from "lucide-react"

import { SidebarAppearance } from "@/components/Common/Appearance"
import { Logo } from "@/components/Common/Logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import useAuth from "@/hooks/useAuth"
import { type Item, Main } from "./Main"
import { User } from "./User"

const baseItems: Item[] = [
  {
    icon: LayoutGrid,
    title: "Dashboard",
    path: "/dashboard",
  },
  {
    icon: ShoppingCart,
    title: "Marketplace",
    path: "/marketplace",
  },
  {
    icon: Zap,
    title: "My Energy",
    path: "/my-energy",
  },
  {
    icon: Receipt,
    title: "Transactions",
    path: "/transactions",
  },
  {
    icon: Landmark,
    title: "Energy Bank",
    path: "/energy-bank",
  },
  {
    icon: MapIcon,
    title: "Community Map",
    path: "/community-map",
  },
]

export function AppSidebar() {
  const { user: currentUser } = useAuth()

  const items = currentUser?.is_superuser
    ? [...baseItems, { icon: Users, title: "Admin", path: "/admin" }]
    : baseItems

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3 px-4 py-6 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <RouterLink to="/dashboard">
          <Logo variant="responsive" asLink={false} />
        </RouterLink>
        <p className="px-0.5 text-[10px] font-bold tracking-[0.18em] text-muted-foreground group-data-[collapsible=icon]:hidden">
          WOLLONGONG COMMUNITY
        </p>
      </SidebarHeader>
      <SidebarContent>
        <Main items={items} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarAppearance />
        <User user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  )
}

export default AppSidebar
