import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Bike, CalendarDays, Pencil, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

const RouteLocationPicker = lazy(() =>
  import('../components/RouteMap').then((module) => ({
    default: module.RouteLocationPicker,
  })),
)

function toLocalDateTime(value) {
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  const local = new Date(date.getTime() - offset).toISOString()
  return {
    date: local.slice(0, 10),
    time: local.slice(11, 16),
  }
}

function RideEditor({ ride, onSave, onClose, saving }) {
  const localDeparture = toLocalDateTime(ride.departureAt)
  const [form, setForm] = useState({
    from: ride.from,
    to: ride.to,
    date: localDeparture.date,
    time: localDeparture.time,
    vehicle: ride.vehicle,
    price: String(ride.price),
    seatCapacity: String(ride.seatCapacity ?? 1),
    pickupLocation: ride.pickupLocation || null,
    destinationLocation: ride.destinationLocation || null,
  })

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSave(ride._id, {
      from: form.from.trim(),
      to: form.to.trim(),
      departureAt: new Date(`${form.date}T${form.time}`).toISOString(),
      vehicle: form.vehicle.trim(),
      price: Number(form.price),
      seatCapacity: Number(form.seatCapacity),
      pickupLocation: form.pickupLocation,
      destinationLocation: form.destinationLocation,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium text-heading">
        Pickup
        <input
          required
          name="from"
          value={form.from}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Destination
        <input
          required
          name="to"
          value={form.to}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Date
        <input
          required
          type="date"
          name="date"
          value={form.date}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Departure time
        <input
          required
          type="time"
          name="time"
          value={form.time}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Vehicle
        <input
          required
          name="vehicle"
          value={form.vehicle}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Contribution per seat
        <input
          required
          type="number"
          min="0"
          step="1"
          name="price"
          value={form.price}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <label className="text-sm font-medium text-heading">
        Passenger capacity
        <input
          required
          type="number"
          min="1"
          max="1"
          step="1"
          name="seatCapacity"
          value={form.seatCapacity}
          onChange={handleChange}
          className="mt-1 w-full rounded-xl border border-border px-3 py-2.5 font-normal"
        />
      </label>
      <div className="sm:col-span-2">
        <Suspense
          fallback={
            <p className="rounded-xl bg-background p-4 text-sm text-muted">
              Loading map...
            </p>
          }
        >
          <RouteLocationPicker
            pickupLocation={form.pickupLocation}
            destinationLocation={form.destinationLocation}
            onChange={(pickupLocation, destinationLocation) =>
              setForm((current) => ({
                ...current,
                pickupLocation,
                destinationLocation,
              }))
            }
          />
        </Suspense>
      </div>
      <div className="flex gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save changes'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-heading"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function MyRides() {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState('')
  const [updatingId, setUpdatingId] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function loadRides() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/rides/mine`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Unable to load your rides.')
        setRides(data.rides)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadRides()
    return () => controller.abort()
  }, [refreshKey])

  const updateRide = async (rideId, changes) => {
    setUpdatingId(rideId)
    setError('')
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rides/${encodeURIComponent(rideId)}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changes),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update this ride.')
      setEditingId('')
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setUpdatingId('')
    }
  }

  const cancelRide = async (rideId) => {
    if (!window.confirm('Cancel this ride? Pending requests will also be cancelled.')) return
    setUpdatingId(rideId)
    setError('')
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rides/${encodeURIComponent(rideId)}`,
        { method: 'DELETE', credentials: 'include' },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to cancel this ride.')
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setUpdatingId('')
    }
  }

  const updateRideStatus = async (rideId, status) => {
    setUpdatingId(rideId)
    setError('')
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rides/${encodeURIComponent(rideId)}/status`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update ride status.')
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex items-center gap-4">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">My Rides</h1>
            <p className="mt-1 text-sm text-muted">Manage rides you have published.</p>
          </div>
        </header>

        {loading && <p className="rounded-2xl bg-white p-6 text-muted">Loading your rides...</p>}
        {error && (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && rides.length === 0 && (
          <div className="rounded-3xl border border-border bg-white p-8 text-center">
            <Bike className="mx-auto text-primary" size={28} />
            <h2 className="mt-3 font-bold text-heading">No rides published yet</h2>
            <Link to="/rides/offer" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">
              Offer a Ride
            </Link>
          </div>
        )}

        {!loading && !error && rides.length > 0 && (
          <div className="space-y-5">
            {rides.map((ride) => {
              const canManage = ride.status === 'available' && ride.displayStatus === 'Upcoming'
              return (
                <article key={ride._id} className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-heading">
                      <CalendarDays size={17} className="text-primary" />
                      {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ride.departureAt))}
                    </div>
                    <span className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-primary">
                      {ride.displayStatus}
                    </span>
                  </div>
                  <div className="my-4 flex items-center gap-3 font-semibold text-heading">
                    <span className="min-w-0 flex-1 break-words">{ride.from}</span>
                    <ArrowRight size={18} className="shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 break-words text-right">{ride.to}</span>
                  </div>
                  <p className="text-sm text-muted">
                    {ride.vehicle} · ₹{ride.price} per seat · {ride.availableSeats} of {ride.seatCapacity ?? 1} passenger seats available
                  </p>

                  {canManage && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingId(editingId === ride._id ? '' : ride._id)}
                        disabled={Boolean(updatingId)}
                        className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary disabled:opacity-60"
                      >
                        <Pencil size={15} /> Edit ride
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelRide(ride._id)}
                        disabled={
                          Boolean(updatingId) ||
                          (ride.status === 'available' &&
                            new Date(ride.departureAt) > new Date())
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-muted disabled:opacity-60"
                      >
                        <X size={15} /> Cancel ride
                      </button>
                    </div>
                  )}
                  {['available', 'ongoing'].includes(ride.status) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRideStatus(
                          ride._id,
                          ride.status === 'ongoing' ? 'completed' : 'ongoing',
                        )
                      }
                      disabled={Boolean(updatingId)}
                      className="mt-3 rounded-xl bg-lavender px-4 py-2.5 text-sm font-semibold text-primary disabled:opacity-60"
                    >
                      {updatingId === ride._id
                        ? 'Updating...'
                        : ride.status === 'ongoing'
                          ? 'Mark completed'
                          : 'Mark ongoing'}
                    </button>
                  )}

                  {editingId === ride._id && (
                    <RideEditor
                      ride={ride}
                      onSave={updateRide}
                      onClose={() => setEditingId('')}
                      saving={updatingId === ride._id}
                    />
                  )}

                  <section className="mt-5 border-t border-border pt-4">
                    <h2 className="text-sm font-bold text-heading">Passengers and requests</h2>
                    {ride.bookings.length === 0 ? (
                      <p className="mt-2 text-sm text-muted">No booking requests yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {ride.bookings.map((booking) => (
                          <li key={booking._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background px-4 py-3">
                            <span className="text-sm font-medium text-heading">
                              {booking.passenger?.name || 'Passenger'}
                              <span className="ml-2 text-muted">{booking.passenger?.mobile || booking.passenger?.email}</span>
                            </span>
                            <span className="text-xs font-semibold capitalize text-primary">{booking.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {ride.bookings.some((booking) => booking.status === 'pending') && (
                      <Link to="/bookings" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
                        Review pending requests
                      </Link>
                    )}
                  </section>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}

export default MyRides
