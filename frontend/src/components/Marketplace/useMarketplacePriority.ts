import { useQuery } from "@tanstack/react-query"

import { MarketplaceService } from "@/client"

// Shared by marketplace.tsx (sorting) and ListingCard.tsx (the badge) — one
// query key so react-query dedupes them into a single request per page load.
export const MARKETPLACE_PRIORITY_QUERY_KEY = ["marketplace-priority"]

export function useMarketplacePriority() {
  return useQuery({
    queryKey: MARKETPLACE_PRIORITY_QUERY_KEY,
    queryFn: () => MarketplaceService.readMarketplacePriority(),
  })
}
