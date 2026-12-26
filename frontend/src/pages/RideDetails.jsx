import { lazy, Suspense, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CalendarDays,
  IndianRupee,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { API_BASE_URL } from '../api'

const RideRouteMap = lazy(() =>
  import('../components/RouteMap').then((module) => ({
    default: module.RideRouteMap,
  })),
)

function formatDeparture(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value))
}

function RideDetails() {
  const { id } = useParams()

    const [requesting, setRequesting] = useState(false)
  const [ride, setRide] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [requestSent, setRequestSent] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadRide() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/rides/${encodeURIComponent(id)}`,
          {
            credentials: 'include',
            signal: controller.signal,
          },
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load this ride.')
        }

        setRide(data.ride)
        setRequestSent(false)
        setMessage('')
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadRide()

    return () => controller.abort()
  }, [id])
  const handleRequestSeat = async () => {
  setError('')
  setMessage('')
  setRequesting(true)

  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        rideId: id,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setError(data.message || 'Unable to request a seat.')
      return
    }

    setRequestSent(true)
    setMessage('Seat request sent! Waiting for the driver’s response.')
  } catch {
    setError('Unable to connect to the server. Please try again.')
  } finally {
    setRequesting(false)
  }
}

  const canRequestSeat =
    ride?.status === 'available' &&
    ride?.availableSeats > 0 &&
    new Date(ride?.departureAt) > new Date()

  return (
    <main className="min-h-screen bg-background px-4 pb-32 pt-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7 flex items-center gap-4">
          <Link
            to="/rides/find"
            aria-label="Back to find a ride"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">
              Ride Details
            </h1>
            <p className="mt-1 text-sm text-muted">
              Review your journey.
            </p>
          </div>
        </header>

        {loading && (
          <p className="rounded-2xl bg-white p-6 text-muted">
            Loading ride details...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-red-50 p-5 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {!loading && !error && ride && (
          <div className="space-y-5">
            {/* Route */}
            <section className="rounded-3xl bg-lavender p-6">
              <p className="text-sm font-semibold text-primary">Your route</p>

              <div className="mt-4 flex items-center gap-3">
                <span className="min-w-0 flex-1 break-words text-lg font-bold text-heading">
                  {ride.from}
                </span>

                <ArrowRight size={20} className="shrink-0 text-primary" />

                <span className="min-w-0 flex-1 break-words text-right text-lg font-bold text-heading">
                  {ride.to}
                </span>
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-lg font-bold text-heading">Route map</h2>
              <Suspense
                fallback={
                  <p className="rounded-xl bg-background p-4 text-sm text-muted">
                    Loading map...
                  </p>
                }
              >
                <RideRouteMap
                  pickupLocation={ride.pickupLocation}
                  destinationLocation={ride.destinationLocation}
                />
              </Suspense>
            </section>

            {/* Driver */}
            <section className="rounded-3xl border border-border bg-white p-6 shadow-sm">
              <h2 className="font-bold text-heading">Your driver</h2>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-lavender text-primary">
                  <UserRound size={23} />
                </div>

                <div>
                  <p className="font-semibold text-heading">
                    {ride.driver?.name || 'Ride provider'}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Driver verification is not available yet
                  </p>
                </div>
              </div>
            </section>

            {/* Trip details */}
            <section className="rounded-3xl border border-border bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-heading">Trip details</h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <CalendarDays size={20} className="shrink-0 text-primary" />
                  <div>
                    <p className="text-xs text-muted">Departure</p>
                    <p className="mt-1 text-sm font-semibold text-heading">
                      {formatDeparture(ride.departureAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Bike size={20} className="shrink-0 text-primary" />
                  <div>
                    <p className="text-xs text-muted">Vehicle</p>
                    <p className="mt-1 text-sm font-semibold text-heading">
                      {ride.vehicle}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <IndianRupee size={20} className="shrink-0 text-primary" />
                  <div>
                    <p className="text-xs text-muted">Contribution per seat</p>
                    <p className="mt-1 text-sm font-semibold text-heading">
                      ₹{ride.price}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted">Availability</p>
                  <p className="mt-1 text-sm font-semibold capitalize text-heading">
                    {ride.displayStatus || ride.status} · {ride.availableSeats} of {ride.seatCapacity ?? 1} passenger seats available
                  </p>
                </div>
              </div>
            </section>

            {/* Safety */}
            <section className="rounded-3xl bg-[#e0f8e5] p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck size={22} className="shrink-0 text-success" />

                <div>
                  <h2 className="font-bold text-heading">
                    Safety &amp; Guidelines
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    Wear a helmet, follow traffic rules, and report any
                    concerns.
                  </p>
                </div>
              </div>
            </section>

            {message && (
              <p
                role="status"
                className="rounded-xl bg-lavender px-4 py-3 text-sm text-primary-dark"
              >
                {message}
              </p>
            )}

            {/* Desktop button */}
            <button
              type="button"
              onClick={handleRequestSeat}
              disabled={requesting || requestSent || !canRequestSeat}
              className="hidden w-full rounded-xl bg-primary px-5 py-4 font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60 md:block"
            >
              {requesting
                ? 'Sending request...'
                : requestSent
                  ? 'Request sent'
                  : canRequestSeat
                    ? `Request Seat · ₹${ride.price}`
                    : 'Ride unavailable'}
            </button>
          </div>
        )}
      </div>

      {/* Mobile button */}
      {!loading && !error && ride && (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
          <button
            type="button"
            onClick={handleRequestSeat}
            disabled={requesting || requestSent || !canRequestSeat}
            className="w-full rounded-xl bg-primary px-5 py-4 font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {requesting
              ? 'Sending request...'
              : requestSent
                ? 'Request sent'
                : canRequestSeat
                  ? `Request Seat · ₹${ride.price}`
                  : 'Ride unavailable'}
          </button>
        </div>
      )}
    </main>
  )
}

export default RideDetails