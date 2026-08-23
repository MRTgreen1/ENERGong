import { useSuspenseQuery } from "@tanstack/react-query"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { Building2, MapPin, Radio, Zap } from "lucide-react"
import { useMemo, useState } from "react"
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
} from "react-leaflet"

import { CommunityService, MarketplaceService } from "@/client"
import { useTheme } from "@/components/theme-provider"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { wombarraEnergyMap } from "@/data/wombarraEnergyMap"
import { formatKwh } from "@/utils"

// The postcode covering the Wombarra/Coledale/Austinmer/Scarborough/Clifton
// stretch this source map surveys — one of the 19 postcodes in EnerGong's
// imported Wollongong council dataset, so real (if currently sparse) EnerGong
// data exists for it.
const WOMBARRA_POSTCODE = "2515"

const zoneSubstationIcon = L.divIcon({
  className: "",
  html: `<div style="
    display:flex;align-items:center;justify-content:center;
    width:28px;height:28px;border-radius:9999px;
    background:var(--primary);color:var(--primary-foreground);
    box-shadow:0 0 0 4px color-mix(in oklch, var(--primary) 25%, transparent);
    font-size:14px;line-height:1;
  ">⚡</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

function MapLegend() {
  return (
    <div className="flex flex-col gap-2 text-xs text-muted-foreground">
      <div className="flex items-center gap-1.5">
        <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
          ⚡
        </span>
        Zone substation
      </div>
      {wombarraEnergyMap.feeders.map((feeder) => (
        <div key={feeder.code} className="flex items-center gap-1.5">
          <span
            className="inline-block h-0.5 w-4 shrink-0 rounded-full"
            style={{ backgroundColor: feeder.color }}
          />
          {feeder.name} feeder
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <span className="inline-block size-2 shrink-0 rounded-full border border-foreground/40 bg-foreground/20" />
        Distribution substation
      </div>
      <div className="flex items-center gap-1.5">
        <Building2 className="size-3.5 shrink-0" />
        Commercial / community site
      </div>
    </div>
  )
}

function EnerGongAreaContext() {
  const { data: postcode } = useSuspenseQuery({
    queryKey: ["postcode-energy-stats", WOMBARRA_POSTCODE],
    queryFn: () =>
      CommunityService.readPostcode({ postcode: WOMBARRA_POSTCODE }),
  })
  const { data: listings } = useSuspenseQuery({
    queryKey: ["marketplace-listings"],
    queryFn: () => MarketplaceService.listListings({ limit: 100 }),
  })

  const localListings = listings.filter(
    (listing) => listing.postcode === WOMBARRA_POSTCODE,
  )
  const localAvailableKwh = localListings.reduce(
    (sum, listing) => sum + Number(listing.remaining_kwh),
    0,
  )

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          EnerGong live data — postcode {WOMBARRA_POSTCODE}
        </p>
        <p className="mt-1 text-muted-foreground">
          {localListings.length === 0
            ? "No active EnerGong marketplace listings in this postcode yet."
            : `${localListings.length} active marketplace listing${localListings.length === 1 ? "" : "s"} · ${formatKwh(localAvailableKwh)} available.`}
        </p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {postcode.period ?? "2021/22"} council electricity profile
        </p>
        <p className="mt-1 text-muted-foreground">
          {(Number(postcode.domestic_share) * 100).toFixed(0)}% domestic ·{" "}
          {(Number(postcode.commercial_share) * 100).toFixed(0)}% commercial ·{" "}
          {(Number(postcode.industrial_share) * 100).toFixed(0)}% industrial
          consumption mix; historical council data, not live metering.
        </p>
      </div>
    </div>
  )
}

export function CommunityEnergyMap() {
  const { resolvedTheme } = useTheme()
  const [showInfrastructure, setShowInfrastructure] = useState(true)
  const [showCommercial, setShowCommercial] = useState(true)

  const bounds = useMemo<L.LatLngBoundsExpression>(() => {
    const points: [number, number][] = [
      [
        wombarraEnergyMap.zoneSubstation.lat,
        wombarraEnergyMap.zoneSubstation.lng,
      ],
      ...wombarraEnergyMap.substations.map(
        (s) => [s.lat, s.lng] as [number, number],
      ),
      ...wombarraEnergyMap.commercialSites.map(
        (c) => [c.lat, c.lng] as [number, number],
      ),
    ]
    return L.latLngBounds(points).pad(0.08)
  }, [])

  const tileUrl =
    resolvedTheme === "dark"
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <Radio className="size-4 text-primary" />
          Community Energy Map — Wombarra
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {wombarraEnergyMap.meta.note} Source: {wombarraEnergyMap.meta.source}.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="layer-infrastructure"
              checked={showInfrastructure}
              onCheckedChange={(checked) =>
                setShowInfrastructure(checked === true)
              }
            />
            <Label htmlFor="layer-infrastructure" className="font-normal">
              <Zap className="mr-1 inline size-3.5" />
              Energy infrastructure
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="layer-commercial"
              checked={showCommercial}
              onCheckedChange={(checked) => setShowCommercial(checked === true)}
            />
            <Label htmlFor="layer-commercial" className="font-normal">
              <Building2 className="mr-1 inline size-3.5" />
              Commercial &amp; community sites
            </Label>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="h-[420px] w-full overflow-hidden rounded-xl border border-border">
            <MapContainer
              bounds={bounds}
              scrollWheelZoom={false}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                url={tileUrl}
              />

              {showInfrastructure && (
                <>
                  {wombarraEnergyMap.feeders.map((feeder) => (
                    <Polyline
                      key={feeder.code}
                      positions={feeder.paths}
                      pathOptions={{ color: feeder.color, weight: 3 }}
                    >
                      <Popup>
                        <b>{feeder.name} feeder</b>
                        <br />
                        HV backbone · Wombarra ZS circuit
                      </Popup>
                    </Polyline>
                  ))}

                  {wombarraEnergyMap.substations.map((sub) => (
                    <CircleMarker
                      key={`${sub.lat},${sub.lng}`}
                      center={[sub.lat, sub.lng]}
                      radius={4}
                      pathOptions={{
                        color: "var(--foreground)",
                        weight: 1,
                        fillColor: "var(--muted-foreground)",
                        fillOpacity: 0.7,
                      }}
                    >
                      <Popup>
                        <b>Distribution substation</b>
                        <br />
                        Feeder: {sub.feeder}
                        <br />
                        Capacity: {sub.capacityKva.toFixed(0)} kVA
                      </Popup>
                    </CircleMarker>
                  ))}

                  <Marker
                    position={[
                      wombarraEnergyMap.zoneSubstation.lat,
                      wombarraEnergyMap.zoneSubstation.lng,
                    ]}
                    icon={zoneSubstationIcon}
                  >
                    <Popup>
                      <b>{wombarraEnergyMap.zoneSubstation.name}</b>
                      <br />
                      Approximate location · source field-survey data
                    </Popup>
                  </Marker>
                </>
              )}

              {showCommercial &&
                wombarraEnergyMap.commercialSites.map((site) => (
                  <CircleMarker
                    key={site.name}
                    center={[site.lat, site.lng]}
                    radius={6}
                    pathOptions={{
                      color: "var(--warning)",
                      weight: 1,
                      fillColor: "var(--warning)",
                      fillOpacity: 0.6,
                    }}
                  >
                    <Popup>
                      <b>{site.name}</b>
                      <br />
                      {site.category.replace(/_/g, " ")}
                      <br />
                      Est. {site.estimatedAnnualMwh.toLocaleString()} MWh/yr
                      (modelled, not metered)
                    </Popup>
                  </CircleMarker>
                ))}
            </MapContainer>
          </div>

          <div className="flex flex-col gap-4">
            <MapLegend />
            <div className="border-t border-border pt-3">
              <EnerGongAreaContext />
            </div>
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          Covers ~{wombarraEnergyMap.meta.homes.toLocaleString()} homes around
          the Wombarra zone substation (postcode {WOMBARRA_POSTCODE}). Source
          map data is a static reference snapshot, kept separate from EnerGong's
          own live marketplace and community data above.
        </p>
      </CardContent>
    </Card>
  )
}
