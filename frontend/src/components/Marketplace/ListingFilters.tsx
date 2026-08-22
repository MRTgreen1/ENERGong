import { Search } from "lucide-react"

import type { PeerType } from "@/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface ListingFiltersState {
  search: string
  peerType: PeerType | "ALL"
  maxPrice: string
  minAmount: string
}

export const defaultListingFilters: ListingFiltersState = {
  search: "",
  peerType: "ALL",
  maxPrice: "",
  minAmount: "",
}

interface ListingFiltersProps {
  value: ListingFiltersState
  onChange: (value: ListingFiltersState) => void
}

export function ListingFilters({ value, onChange }: ListingFiltersProps) {
  const update = (patch: Partial<ListingFiltersState>) =>
    onChange({ ...value, ...patch })

  const hasActiveFilters =
    value.search !== "" ||
    value.peerType !== "ALL" ||
    value.maxPrice !== "" ||
    value.minAmount !== ""

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
        <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
          <Label htmlFor="listing-search">Suburb or postcode</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="listing-search"
              placeholder="e.g. 2501"
              className="pl-8"
              value={value.search}
              onChange={(e) => update({ search: e.target.value })}
            />
          </div>
        </div>

        <div className="flex min-w-[170px] flex-col gap-1.5">
          <Label htmlFor="listing-type">Source type</Label>
          <Select
            value={value.peerType}
            onValueChange={(v) =>
              update({ peerType: v as ListingFiltersState["peerType"] })
            }
          >
            <SelectTrigger id="listing-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All sources</SelectItem>
              <SelectItem value="RESIDENTIAL">Residential</SelectItem>
              <SelectItem value="COMMERCIAL">Commercial</SelectItem>
              <SelectItem value="INDUSTRIAL">Industrial</SelectItem>
              <SelectItem value="BATTERY">Battery storage</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex w-32 flex-col gap-1.5">
          <Label htmlFor="listing-max-price">Max $/kWh</Label>
          <Input
            id="listing-max-price"
            type="number"
            step="any"
            min="0"
            placeholder="Any"
            value={value.maxPrice}
            onChange={(e) => update({ maxPrice: e.target.value })}
          />
        </div>

        <div className="flex w-28 flex-col gap-1.5">
          <Label htmlFor="listing-min-amount">Min kWh</Label>
          <Input
            id="listing-min-amount"
            type="number"
            step="any"
            min="0"
            placeholder="Any"
            value={value.minAmount}
            onChange={(e) => update({ minAmount: e.target.value })}
          />
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onChange(defaultListingFilters)}
          >
            Clear filters
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
