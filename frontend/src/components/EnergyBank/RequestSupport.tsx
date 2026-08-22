import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, Plus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { EnergyBankService, type EnergyRequestCreate } from "@/client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"

const urgencies = ["LOW", "MEDIUM", "HIGH"] as const

const formSchema = z.object({
  amount_kwh: z.number().positive({ message: "Must be greater than 0" }),
  purpose: z.string().min(1, { message: "Purpose is required" }).max(500),
  urgency: z.enum(urgencies),
})

type FormData = z.infer<typeof formSchema>

const RequestSupport = () => {
  const [isOpen, setIsOpen] = useState(false)
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: { amount_kwh: 0, purpose: "", urgency: "MEDIUM" },
  })

  const mutation = useMutation({
    mutationFn: (data: EnergyRequestCreate) =>
      EnergyBankService.createEnergyBankRequest({ requestBody: data }),
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["energy-bank-requests"] })
    },
  })

  const onSubmit = (data: FormData) => {
    mutation.mutate(data)
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset()
      mutation.reset()
    }
    setIsOpen(next)
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2" />
          Request support
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {mutation.isSuccess ? (
          <>
            <DialogHeader className="items-center text-center">
              <CheckCircle2 className="size-10 text-success" />
              <DialogTitle>Request submitted</DialogTitle>
              <DialogDescription>
                Request #{mutation.data.id.slice(0, 8).toUpperCase()}
              </DialogDescription>
            </DialogHeader>
            <p className="text-center text-sm text-muted-foreground">
              Status: awaiting Energy Bank review
            </p>
            <DialogFooter>
              <Button onClick={() => handleOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Request Energy Bank support</DialogTitle>
              <DialogDescription>
                Ask for help when no suitable marketplace supply exists.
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
                          Amount (kWh){" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            {...field}
                            onChange={(e) =>
                              field.onChange(e.target.valueAsNumber)
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="purpose"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Purpose <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="What is this energy for?"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="urgency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Urgency</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {urgencies.map((urgency) => (
                              <SelectItem key={urgency} value={urgency}>
                                {urgency.charAt(0) +
                                  urgency.slice(1).toLowerCase()}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                    Submit request
                  </LoadingButton>
                </DialogFooter>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default RequestSupport
