import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { EnergyRequestPublic } from "@/client"
import { NgoService } from "@/client"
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
import { handleError } from "@/utils"

const formSchema = z.object({
  rejection_reason: z
    .string()
    .min(1, { message: "A reason is required" })
    .max(500),
})
type FormData = z.infer<typeof formSchema>

interface ReviewActionsProps {
  request: EnergyRequestPublic
}

const ReviewActions = ({ request }: ReviewActionsProps) => {
  const [rejectOpen, setRejectOpen] = useState(false)
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["energy-bank-review-queue"] })

  const approveMutation = useMutation({
    mutationFn: () => NgoService.approveRequest({ requestId: request.id }),
    onSuccess: () => showSuccessToast("Request approved"),
    onError: handleError.bind(showErrorToast),
    onSettled: invalidate,
  })

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: { rejection_reason: "" },
  })

  const rejectMutation = useMutation({
    mutationFn: (data: FormData) =>
      NgoService.rejectRequest({ requestId: request.id, requestBody: data }),
    onSuccess: () => {
      showSuccessToast("Request rejected")
      form.reset()
      setRejectOpen(false)
    },
    onError: handleError.bind(showErrorToast),
    onSettled: invalidate,
  })

  return (
    <div className="flex justify-end gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={() => setRejectOpen(true)}
        disabled={approveMutation.isPending}
      >
        Reject
      </Button>
      <Button
        size="sm"
        onClick={() => approveMutation.mutate()}
        disabled={approveMutation.isPending}
      >
        Approve
      </Button>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject request</DialogTitle>
            <DialogDescription>
              Let the requester know why this request can't be approved.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((data) =>
                rejectMutation.mutate(data),
              )}
            >
              <div className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="rejection_reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reason <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Reason for rejection" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={rejectMutation.isPending}>
                    Cancel
                  </Button>
                </DialogClose>
                <LoadingButton
                  type="submit"
                  variant="destructive"
                  loading={rejectMutation.isPending}
                >
                  Reject request
                </LoadingButton>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ReviewActions
