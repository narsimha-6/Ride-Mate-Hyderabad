import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CalendarDays,
  MapPin,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { API_BASE_URL } from '../api'

function formatDeparture(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function AvailableRides() {
  const location = useLocation()
  const search = location.state?.search
  const hasSearch = Boolean(
    search?.from && search?.to && search?.date && search?.time,
  )
  const invalidSearchTime =
    hasSearch && Number.isNaN(new Date(`${search.date}T${search.time}`).getTime())

  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('departureAt')

  useEffect(() => {
    if (!hasSearch || invalidSearchTime) {
      return
    }
    const departure = new Date(`${search.date}T${search.time}`)

    const controller = new AbortController()

    async function loadRides() {
      setLoading(true)
      setError('')

      try {
        const params = new URLSearchParams({
          from: search.from,
          to: search.to,
          departureAt: departure.toISOString(),
          sort,
        })

        const response = await fetch(
          `${API_BASE_URL}/api/rides?${params.toString()}`,
          {
            credentials: 'include',
            signal: controller.signal,
          },
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to search for rides.')
        }

        setRides(data.rides)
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

    loadRides()

    return () => controller.abort()
  }, [search?.from, search?.to, search?.date, search?.time, sort, hasSearch, invalidSearchTime])

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center gap-4">
          <Link
            to="/rides/find"
            aria-label="Back to find a ride"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">
              Available Rides
            </h1>
            <p className="mt-1 text-sm text-muted">
              Find a journey that works for you.
            </p>
          </div>
        </header>

        {hasSearch ? (
          <section className="mt-7 rounded-3xl bg-lavender p-5">
            <div className="flex flex-wrap items-center gap-2 font-bold text-heading">
              <MapPin size={18} className="text-primary" />
              <span>{search.from}</span>
              <ArrowRight size={16} className="text-primary" />
              <span>{search.to}</span>
            </div>

            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <CalendarDays size={16} />
              {search.date} · {search.time}
            </p>

            <Link
              to="/rides/find"
              className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
            >
              Edit search
            </Link>
          </section>
        ) : (
          <div className="mt-7 rounded-3xl bg-white p-6 text-center">
            <p className="text-heading">
              Please enter your route, date and time first.
            </p>
            <Link
              to="/rides/find"
              className="mt-4 inline-block font-semibold text-primary"
            >
              Find a Ride
            </Link>
          </div>
        )}

        {hasSearch && (
          <section className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-heading">
                {loading ? 'Searching...' : `${rides.length} rides found`}
              </h2>
              <label className="flex items-center gap-2 text-sm text-muted">
                Sort by
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="rounded-lg border border-border bg-white px-3 py-2 text-sm text-heading"
                >
                  <option value="departureAt">Departure: earliest first</option>
                  <option value="departureAt_desc">Departure: latest first</option>
                </select>
              </label>
            </div>

            {(error || invalidSearchTime) && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error || 'Please choose a valid date and time.'}
              </p>
            )}

            {!loading && !error && !invalidSearchTime && rides.length === 0 && (
              <div className="rounded-3xl bg-white p-6 text-center">
                <p className="font-semibold text-heading">
                  No matching rides found
                </p>
                <p className="mt-2 text-sm text-muted">
                  Try another route or time.
                </p>
              </div>
            )}

            {!loading && !error && !invalidSearchTime && (
              <div className="grid gap-4 md:grid-cols-2">
                {rides.map((ride) => (
                  <article
                    key={ride._id}
                    className="rounded-3xl border border-border bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-heading">
                          {ride.driver?.name || 'Ride provider'}
                        </h3>
                        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                          <Bike size={16} className="text-primary" />
                          {ride.vehicle}
                        </p>
                      </div>

                      <p className="text-lg font-bold text-primary">
                        ₹{ride.price}
                        <span className="block text-xs font-normal text-muted">
                          per seat
                        </span>
                      </p>
                    </div>

                    <div className="my-4 h-px bg-border" />

                    <div className="flex items-center gap-3 font-semibold text-heading">
                      <span className="min-w-0 flex-1 break-words">
                        {ride.from}
                      </span>
                      <ArrowRight size={18} className="shrink-0 text-primary" />
                      <span className="min-w-0 flex-1 break-words text-right">
                        {ride.to}
                      </span>
                    </div>

                    <p className="mt-4 text-sm text-muted">
                      {formatDeparture(ride.departureAt)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {ride.availableSeats} of {ride.seatCapacity ?? 1} passenger seats available
                    </p>
                    <Link
                      to={`/rides/${ride._id}`}
                      className="mt-5 flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
                    >
                      View Details
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}

export default AvailableRides