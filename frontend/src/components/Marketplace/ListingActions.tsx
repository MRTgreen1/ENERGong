import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { EnergyListingPublic } from "@/client"
import { MarketplaceService } from "@/client"
import { Button } from "@/components/ui/button"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"

interface ListingActionsProps {
  listing: EnergyListingPublic
  isOwnListing: boolean
  onBuy: () => void
}

const ListingActions = ({
  listing,
  isOwnListing,
  onBuy,
}: ListingActionsProps) => {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  const cancelMutation = useMutation({
    mutationFn: () =>
      MarketplaceService.cancelListing({ listingId: listing.id }),
    onSuccess: () => showSuccessToast("Listing cancelled"),
    onError: handleError.bind(showErrorToast),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] }),
  })

  if (isOwnListing) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => cancelMutation.mutate()}
        disabled={cancelMutation.isPending}
      >
        Cancel
      </Button>
    )
  }

  return (
    <Button size="sm" onClick={onBuy}>
      Buy
    </Button>
  )
}

export default ListingActions
