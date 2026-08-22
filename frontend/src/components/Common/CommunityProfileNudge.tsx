import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { MapPin } from "lucide-react"

import { ProfileService } from "@/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export function CommunityProfileNudge() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => ProfileService.readMyProfile(),
  })

  if (isLoading || profile) return null

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <MapPin className="size-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium">Complete your Community Profile</p>
            <p className="text-sm text-muted-foreground">
              Tell us your suburb, housing, and energy access so EnerGong can
              stay grounded in the Wollongong community.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link to="/settings">Set up profile</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
