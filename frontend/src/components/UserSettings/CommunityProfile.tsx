import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { ProfileService, type UserProfileCreate } from "@/client"
import { Checkbox } from "@/components/ui/checkbox"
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

const housingTypes = ["HOUSE", "APARTMENT", "TOWNHOUSE", "OTHER"] as const
const energySources = [
  "SOLAR",
  "BATTERY",
  "GRID_ONLY",
  "SOLAR_AND_BATTERY",
] as const

const housingTypeLabels: Record<(typeof housingTypes)[number], string> = {
  HOUSE: "House",
  APARTMENT: "Apartment",
  TOWNHOUSE: "Townhouse",
  OTHER: "Other",
}

const energySourceLabels: Record<(typeof energySources)[number], string> = {
  SOLAR: "Solar",
  BATTERY: "Battery",
  GRID_ONLY: "Grid only",
  SOLAR_AND_BATTERY: "Solar & battery",
}

const formSchema = z.object({
  postcode: z
    .string()
    .regex(/^\d{4}$/, { message: "Enter a 4-digit Australian postcode" }),
  suburb: z.string().min(1, { message: "Suburb is required" }),
  housing_type: z.enum(housingTypes, { message: "Select a housing type" }),
  energy_source: z.enum(energySources, {
    message: "Select an energy source",
  }),
  has_rooftop_solar: z.boolean(),
  has_battery: z.boolean(),
  preferred_energy_source: z.enum(["NONE", ...energySources]),
  willing_to_share_energy: z.enum(["UNSPECIFIED", "YES", "NO"]),
})

type FormData = z.infer<typeof formSchema>

const defaultFormValues: FormData = {
  postcode: "",
  suburb: "",
  housing_type: "HOUSE",
  energy_source: "GRID_ONLY",
  has_rooftop_solar: false,
  has_battery: false,
  preferred_energy_source: "NONE",
  willing_to_share_energy: "UNSPECIFIED",
}

const CommunityProfile = () => {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => ProfileService.readMyProfile(),
  })

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    values: profile
      ? {
          postcode: profile.postcode,
          suburb: profile.suburb,
          housing_type: profile.housing_type,
          energy_source: profile.energy_source,
          has_rooftop_solar: profile.has_rooftop_solar ?? false,
          has_battery: profile.has_battery ?? false,
          preferred_energy_source: profile.preferred_energy_source ?? "NONE",
          willing_to_share_energy:
            profile.willing_to_share_energy == null
              ? "UNSPECIFIED"
              : profile.willing_to_share_energy
                ? "YES"
                : "NO",
        }
      : defaultFormValues,
  })

  const mutation = useMutation({
    mutationFn: (data: UserProfileCreate) =>
      ProfileService.upsertMyProfile({ requestBody: data }),
    onSuccess: () => showSuccessToast("Community Profile saved"),
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] })
    },
  })

  const onSubmit = (data: FormData) => {
    mutation.mutate({
      postcode: data.postcode,
      suburb: data.suburb,
      housing_type: data.housing_type,
      energy_source: data.energy_source,
      has_rooftop_solar: data.has_rooftop_solar,
      has_battery: data.has_battery,
      preferred_energy_source:
        data.preferred_energy_source === "NONE"
          ? undefined
          : data.preferred_energy_source,
      willing_to_share_energy:
        data.willing_to_share_energy === "UNSPECIFIED"
          ? undefined
          : data.willing_to_share_energy === "YES",
    })
  }

  return (
    <div className="max-w-lg">
      <h3 className="text-lg font-semibold py-4">Community Profile</h3>
      <p className="text-sm text-muted-foreground pb-4">
        Help ground EnerGong in your Wollongong-area community. This never
        includes your street address.
      </p>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="postcode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Postcode</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="2500"
                      inputMode="numeric"
                      maxLength={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="suburb"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Suburb</FormLabel>
                  <FormControl>
                    <Input placeholder="Wollongong" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="housing_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Housing type</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {housingTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {housingTypeLabels[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="energy_source"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current energy source</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {energySources.map((source) => (
                      <SelectItem key={source} value={source}>
                        {energySourceLabels[source]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex gap-6">
            <FormField
              control={form.control}
              name="has_rooftop_solar"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">
                    Has rooftop solar
                  </FormLabel>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="has_battery"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">Has battery</FormLabel>
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="preferred_energy_source"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Preferred energy source (optional)</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="NONE">No preference</SelectItem>
                    {energySources.map((source) => (
                      <SelectItem key={source} value={source}>
                        {energySourceLabels[source]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="willing_to_share_energy"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Willing to share energy? (optional)</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="UNSPECIFIED">Not specified</SelectItem>
                    <SelectItem value="YES">Yes</SelectItem>
                    <SelectItem value="NO">No</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
            <LoadingButton type="submit" loading={mutation.isPending}>
              Save
            </LoadingButton>
          </div>
        </form>
      </Form>
    </div>
  )
}

export default CommunityProfile
