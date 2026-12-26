import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CalendarDays,
  Ticket,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

const statusStyles = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-[#e0f8e5] text-success',
  rejected: 'bg-red-50 text-red-600',
  cancelled: 'bg-gray-100 text-gray-600',
}

function formatDeparture(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function BookingCard({ booking, onCancel, updating }) {
  const ride = booking.ride

  if (!ride) {
    return (
      <article className="rounded-3xl border border-border bg-white p-5">
        <p className="font-semibold text-heading">
          Ride details are no longer available.
        </p>
        <p className="mt-2 text-sm capitalize text-muted">
          Request status: {booking.status}
        </p>
      </article>
    )
  }

  return (
    <article className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-heading">
          <CalendarDays size={17} className="text-primary" />
          {formatDeparture(ride.departureAt)}
        </p>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
            statusStyles[booking.status] || 'bg-gray-100 text-gray-600'
          }`}
        >
          {booking.status}
        </span>
      </div>

      <div className="my-5 h-px bg-border" />

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">From</p>
          <p className="mt-1 break-words font-semibold text-heading">
            {ride.from}
          </p>
        </div>

        <ArrowRight size={19} className="shrink-0 text-primary" />

        <div className="min-w-0 flex-1 text-right">
          <p className="text-xs text-muted">To</p>
          <p className="mt-1 break-words font-semibold text-heading">
            {ride.to}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-heading">
            {ride.driver?.name || 'Ride provider'}
          </p>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <Bike size={15} />
            {ride.vehicle}
          </p>
        </div>

        <p className="text-lg font-bold text-primary">
          ₹{ride.price}
        </p>
      </div>

      <Link
        to={`/rides/${ride._id}`}
        className="mt-5 flex w-full items-center justify-center rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary transition hover:bg-lavender"
      >
        View Ride Details
      </Link>
      {['pending', 'accepted'].includes(booking.status) && (
        <button
          type="button"
          onClick={() => onCancel(booking._id)}
          disabled={updating}
          className="mt-3 w-full rounded-xl border border-border px-4 py-3 text-sm font-semibold text-muted transition hover:bg-gray-50 disabled:opacity-60"
        >
          {updating ? 'Updating...' : 'Cancel booking'}
        </button>
      )}
    </article>
  )
}

function Bookings() {
  const [bookings, setBookings] = useState([])
  const [received, setReceived] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      setLoading(true)
      setError('')
      try {
        const [mineResponse, receivedResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/bookings/mine`, {
            credentials: 'include',
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/api/bookings/received`, {
            credentials: 'include',
            signal: controller.signal,
          }),
        ])
        const [mineData, receivedData] = await Promise.all([
          mineResponse.json(),
          receivedResponse.json(),
        ])

        if (!mineResponse.ok) {
          throw new Error(mineData.message || 'Unable to load bookings.')
        }
        if (!receivedResponse.ok) {
          throw new Error(receivedData.message || 'Unable to load ride requests.')
        }

        setBookings(mineData.bookings)
        setReceived(receivedData.bookings)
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

    loadBookings()

    return () => controller.abort()
  }, [refreshKey])

  const handleStatusUpdate = async (bookingId, status) => {
    setUpdatingId(bookingId)
    setError('')
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/bookings/${encodeURIComponent(bookingId)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      )
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Unable to update this booking.')
      }
      setRefreshKey((value) => value + 1)
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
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
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-heading shadow-sm transition hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-muted">
              Track your seat requests.
            </p>
          </div>
        </header>

        {loading && (
          <p className="rounded-2xl bg-white p-6 text-muted">
            Loading your bookings...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="rounded-3xl border border-border bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender text-primary">
              <Ticket size={25} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-heading">No bookings yet</h2>

            <p className="mt-2 text-sm text-muted">
              Your seat requests will appear here.
            </p>

            <Link
              to="/rides/find"
              className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
            >
              Find a Ride
            </Link>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && (
          <section
            aria-label="Your bookings"
            className="grid gap-4 md:grid-cols-2"
          >
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onCancel={(id) => handleStatusUpdate(id, 'cancelled')}
                updating={updatingId === booking._id}
              />
            ))}
          </section>
        )}

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-heading">Requests for your rides</h2>
            <p className="mt-1 text-sm text-muted">
              Accept requests while seats are available, or decline them.
            </p>
          </div>

          {!loading && !error && received.length === 0 && (
            <div className="rounded-3xl border border-border bg-white p-6 text-center text-sm text-muted">
              You do not have any passenger requests yet.
            </div>
          )}

          {!loading && !error && received.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {received.map((booking) => (
                <article
                  key={booking._id}
                  className="rounded-3xl border border-border bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-heading">
                        {booking.passenger?.name || 'Passenger'}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {booking.passenger?.email || booking.passenger?.mobile}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        statusStyles[booking.status] || 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  {booking.ride && (
                    <p className="mt-4 text-sm font-medium text-heading">
                      {booking.ride.from} → {booking.ride.to}
                    </p>
                  )}

                  {booking.status === 'pending' && (
                    <div className="mt-5 flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(booking._id, 'accepted')}
                        disabled={Boolean(updatingId)}
                        className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                      >
                        {updatingId === booking._id ? 'Updating...' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(booking._id, 'rejected')}
                        disabled={Boolean(updatingId)}
                        className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-heading hover:bg-gray-50 disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default Bookings