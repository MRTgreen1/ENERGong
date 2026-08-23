import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { Suspense } from "react"
import { describe, expect, it, vi } from "vitest"

import { wombarraEnergyMap } from "@/data/wombarraEnergyMap"

vi.mock("@/components/theme-provider", () => ({
  useTheme: () => ({ resolvedTheme: "dark" }),
}))

vi.mock("@/client", () => ({
  CommunityService: {
    readPostcode: () =>
      Promise.resolve({
        postcode: "2515",
        period: "2021/22",
        domestic_share: "0.5",
        commercial_share: "0.3",
        industrial_share: "0.2",
      }),
  },
  MarketplaceService: {
    listListings: () => Promise.resolve([]),
  },
}))

// react-leaflet needs real layout/DOM measurement that jsdom doesn't provide.
// These tests aren't about Leaflet's own rendering (a well-tested third-party
// library) — they're about whether *our* code passes the right extracted
// data to the right map primitives, so stub each primitive with a plain
// element carrying a testid.
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  Polyline: ({ children }: { children?: ReactNode }) => (
    <div data-testid="feeder-line">{children}</div>
  ),
  CircleMarker: ({ children }: { children?: ReactNode }) => (
    <div data-testid="circle-marker">{children}</div>
  ),
  Marker: ({ children }: { children?: ReactNode }) => (
    <div data-testid="zone-substation-marker">{children}</div>
  ),
  Popup: ({ children }: { children?: ReactNode }) => <>{children}</>,
}))

vi.mock("leaflet", () => ({
  default: {
    divIcon: () => ({}),
    latLngBounds: () => ({ pad: () => [] }),
  },
}))

async function renderMap() {
  const { CommunityEnergyMap } = await import("./CommunityEnergyMap")
  const queryClient = new QueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="loading">
        <CommunityEnergyMap />
      </Suspense>
    </QueryClientProvider>,
  )
}

describe("CommunityEnergyMap", () => {
  it("renders the map container", async () => {
    await renderMap()
    expect(await screen.findByTestId("map-container")).toBeInTheDocument()
  })

  it("renders one layer per feeder plus the substation and commercial markers", async () => {
    await renderMap()
    await screen.findByTestId("map-container")

    expect(screen.getAllByTestId("feeder-line")).toHaveLength(
      wombarraEnergyMap.feeders.length,
    )
    expect(screen.getByTestId("zone-substation-marker")).toBeInTheDocument()
    expect(screen.getAllByTestId("circle-marker")).toHaveLength(
      wombarraEnergyMap.substations.length +
        wombarraEnergyMap.commercialSites.length,
    )
  })
})
