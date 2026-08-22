import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { EnergyListingPublic } from "@/client"
import { TransactionsService } from "@/client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import useCustomToast from "@/hooks/useCustomToast"
import { formatKwh, formatPrice, handleError } from "@/utils"

interface BuyListingDialogProps {
  listing: EnergyListingPublic
  open: boolean
  onOpenChange: (open: boolean) => void
}

const BuyListingDialog = ({
  listing,
  open,
  onOpenChange,
}: BuyListingDialogProps) => {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const remaining = Number(listing.remaining_kwh)

  const formSchema = z.object({
    amount_kwh: z
      .number()
      .positive({ message: "Must be greater than 0" })
      .max(remaining, { message: `Only ${formatKwh(remaining)} available` }),
  })
  type FormData = z.infer<typeof formSchema>

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: { amount_kwh: remaining },
  })

  const mutation = useMutation({
    mutationFn: (amount_kwh: number) =>
      TransactionsService.createTransaction({
        requestBody: { listing_id: listing.id, amount_kwh },
      }),
    onSuccess: () => {
      showSuccessToast("Purchase complete")
      form.reset()
      onOpenChange(false)
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })

  const onSubmit = (data: FormData) => {
    mutation.mutate(data.amount_kwh)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Buy energy</DialogTitle>
          <DialogDescription>
            {formatKwh(remaining)} available at{" "}
            {formatPrice(listing.price_per_kwh)}
            /kWh in {listing.postcode}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid gap-4 py-4">
              <FormField
                control={form.control}
                name="amount_kwh"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Amount (kWh) <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        max={remaining}
                        {...field}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={mutation.isPending}>
                  Cancel
                </Button>
              </DialogClose>
              <LoadingButton type="submit" loading={mutation.isPending}>
                Confirm purchase
              </LoadingButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default BuyListingDialog
