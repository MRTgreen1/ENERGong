import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { CheckCircle2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { EnergyListingPublic, TransactionPublic } from "@/client"
import { TransactionsService } from "@/client"
import { DetailRow } from "@/components/Common/DetailRow"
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
  const { showErrorToast } = useCustomToast()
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
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })

  const onSubmit = (data: FormData) => {
    mutation.mutate(data.amount_kwh)
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset()
      mutation.reset()
    }
    onOpenChange(next)
  }

  const amount = form.watch("amount_kwh") || 0
  const estimatedEnergyCost = amount * Number(listing.price_per_kwh)

  if (mutation.isSuccess) {
    return (
      <TransactionSuccess
        transaction={mutation.data}
        onClose={() => handleOpenChange(false)}
      />
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Buy local energy</DialogTitle>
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

              <div className="rounded-md border bg-muted/30 p-3 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Energy cost</span>
                  <span className="font-medium text-foreground">
                    {formatPrice(estimatedEnergyCost)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-muted-foreground">
                  <span>Network fee</span>
                  <span>added at checkout</span>
                </div>
              </div>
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

interface TransactionSuccessProps {
  transaction: TransactionPublic
  onClose: () => void
}

function TransactionSuccess({ transaction, onClose }: TransactionSuccessProps) {
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center">
          <CheckCircle2 className="size-10 text-success" />
          <DialogTitle>Trade complete</DialogTitle>
          <DialogDescription>
            {formatKwh(transaction.amount_kwh)} purchased for{" "}
            {formatPrice(transaction.total)} total.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2 rounded-md border bg-muted/30 p-3 text-sm">
          <DetailRow
            label="Energy cost"
            value={formatPrice(transaction.energy_cost)}
          />
          <DetailRow
            label="Network fee"
            value={formatPrice(transaction.network_fee)}
          />
          <DetailRow
            label="Total"
            value={formatPrice(transaction.total)}
            emphasis
          />
          <DetailRow
            label="Trade ID"
            value={transaction.id.slice(0, 8).toUpperCase()}
          />
        </div>

        <DialogFooter className="sm:justify-between">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button asChild>
            <Link to="/transactions" onClick={onClose}>
              View transaction
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default BuyListingDialog
