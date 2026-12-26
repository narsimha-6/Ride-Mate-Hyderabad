import { useEffect, useState } from 'react'
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const HYDERABAD_CENTER = [17.385, 78.4867]
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

function isValidLocation(location) {
  return (
    location &&
    Number.isFinite(location.lat) &&
    Number.isFinite(location.lng)
  )
}

function MapClickHandler({ target, onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(target, {
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      })
    },
  })
  return null
}

function LocationMarker({ location, color, label }) {
  if (!isValidLocation(location)) return null

  return (
    <CircleMarker
      center={[location.lat, location.lng]}
      radius={9}
      pathOptions={{ color, fillColor: color, fillOpacity: 0.9 }}
    >
      <Tooltip permanent direction="top">{label}</Tooltip>
    </CircleMarker>
  )
}

function FitRouteBounds({ start, end }) {
  const map = useMap()
  const startLat = start[0]
  const startLng = start[1]
  const endLat = end[0]
  const endLng = end[1]

  useEffect(() => {
    map.fitBounds(
      [
        [startLat, startLng],
        [endLat, endLng],
      ],
      { padding: [36, 36], maxZoom: 13 },
    )
  }, [map, startLat, startLng, endLat, endLng])

  return null
}

export function RouteLocationPicker({
  pickupLocation,
  destinationLocation,
  onChange,
}) {
  const [target, setTarget] = useState('pickupLocation')
  const hasPickup = isValidLocation(pickupLocation)
  const hasDestination = isValidLocation(destinationLocation)

  return (
    <section className="space-y-3" aria-label="Select pickup and destination on map">
      <div>
        <h2 className="text-sm font-semibold text-heading">Pin route locations</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Select a point below, then click the map. Map pins are optional, but add both to show the route.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={target === 'pickupLocation'}
          onClick={() => setTarget('pickupLocation')}
          className={`rounded-xl px-3 py-2 text-sm font-semibold ${
            target === 'pickupLocation' ? 'bg-success text-white' : 'bg-background text-heading'
          }`}
        >
          Select pickup
        </button>
        <button
          type="button"
          aria-pressed={target === 'destinationLocation'}
          onClick={() => setTarget('destinationLocation')}
          className={`rounded-xl px-3 py-2 text-sm font-semibold ${
            target === 'destinationLocation' ? 'bg-primary text-white' : 'bg-background text-heading'
          }`}
        >
          Select destination
        </button>
        {(hasPickup || hasDestination) && (
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-muted"
          >
            Clear map pins
          </button>
        )}
      </div>
      <div data-testid="location-picker-map">
        <MapContainer
          center={HYDERABAD_CENTER}
          zoom={11}
          scrollWheelZoom={false}
          className="h-72 w-full rounded-2xl border border-border sm:h-80"
        >
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
          <MapClickHandler
            target={target}
            onSelect={(field, location) =>
              onChange(
                field === 'pickupLocation' ? location : pickupLocation,
                field === 'destinationLocation' ? location : destinationLocation,
              )
            }
          />
          <LocationMarker location={pickupLocation} color="#16a34a" label="Pickup" />
          <LocationMarker
            location={destinationLocation}
            color="#6d0ddc"
            label="Destination"
          />
        </MapContainer>
      </div>
      <p className="text-xs text-muted">
        {hasPickup && hasDestination
          ? 'Both map locations selected.'
          : 'OpenStreetMap © OpenStreetMap contributors'}
      </p>
    </section>
  )
}

export function RideRouteMap({ pickupLocation, destinationLocation }) {
  if (!isValidLocation(pickupLocation) || !isValidLocation(destinationLocation)) {
    return (
      <p className="rounded-2xl bg-background p-4 text-sm text-muted">
        Map locations were not provided for this ride.
      </p>
    )
  }

  const start = [pickupLocation.lat, pickupLocation.lng]
  const end = [destinationLocation.lat, destinationLocation.lng]
  const center = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]

  return (
    <div aria-label="Ride route map" data-testid="ride-route-map">
      <MapContainer
        center={center}
        zoom={11}
        scrollWheelZoom={false}
        className="h-72 w-full rounded-2xl border border-border sm:h-96"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <FitRouteBounds start={start} end={end} />
        <Polyline positions={[start, end]} pathOptions={{ color: '#6d0ddc', weight: 4 }} />
        <LocationMarker location={pickupLocation} color="#16a34a" label="Pickup" />
        <LocationMarker
          location={destinationLocation}
          color="#6d0ddc"
          label="Destination"
        />
      </MapContainer>
    </div>
  )
}
