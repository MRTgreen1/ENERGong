import { createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"
import { PageHead } from "@/components/Common/PageHead"
import { CommunityEnergyMap } from "@/components/EnergyBank/CommunityEnergyMap"
import { Skeleton } from "@/components/ui/skeleton"

export const Route = createFileRoute("/_layout/community-map")({
  component: CommunityMap,
  head: () => ({
    meta: [{ title: "Community Energy Map - ENERGong" }],
  }),
})

function CommunityMap() {
  return (
    <div className="flex flex-col gap-6">
      <PageHead
        eyebrow="Local infrastructure"
        title="Community Energy Map"
        sub="Where local energy infrastructure exists, and how it relates to EnerGong activity in the area."
      />
      <Suspense
        fallback={<Skeleton className="h-[480px] w-full rounded-2xl" />}
      >
        <CommunityEnergyMap />
      </Suspense>
    </div>
  )
}

export default CommunityMap
