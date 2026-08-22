import { useQuery } from "@tanstack/react-query"

import { CommunityService } from "@/client"

// How far a postcode's MWh-per-customer figure has to sit from the dataset
// average before we say anything — a plain ratio-to-average, not a scored
// or weighted algorithm.
const LOCAL_CONTEXT_THRESHOLD = 0.15

export interface LocalContextLabel {
  label: string
  period?: string
}

// Shared by the dashboard and marketplace listing cards so "local energy
// activity" means the same thing — and carries the same historical-data
// disclaimer — everywhere it's shown.
export function useLocalContextLabel(
  postcode: string | undefined,
): LocalContextLabel | null {
  const { data: allStats } = useQuery({
    queryKey: ["postcode-energy-stats-all"],
    queryFn: () => CommunityService.listPostcodes(),
    enabled: !!postcode,
  })

  if (!allStats || !postcode) return null

  const stats = allStats.find((s) => s.postcode === postcode)
  if (!stats) return null

  const values = allStats
    .map((s) => Number(s.mwh_per_customer))
    .filter((v) => v > 0)
  if (values.length === 0) return null

  const average = values.reduce((sum, v) => sum + v, 0) / values.length
  const ratio = Number(stats.mwh_per_customer) / average

  if (ratio > 1 + LOCAL_CONTEXT_THRESHOLD) {
    return { label: "High local energy demand", period: stats.period }
  }
  if (ratio < 1 - LOCAL_CONTEXT_THRESHOLD) {
    return { label: "Lower local energy demand", period: stats.period }
  }
  return null
}
