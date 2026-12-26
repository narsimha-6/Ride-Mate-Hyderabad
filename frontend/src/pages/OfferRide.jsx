import { lazy, Suspense, useState } from 'react'
import {
  ArrowLeft,
  Bike,
  CalendarDays,
  Clock3,
  IndianRupee,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

const RouteLocationPicker = lazy(() =>
  import('../components/RouteMap').then((module) => ({
    default: module.RouteLocationPicker,
  })),
)

function OfferRide() {
  const [form, setForm] = useState({
    from: '',
    to: '',
    date: '',
    time: '',
    vehicle: '',
    price: '',
    seatCapacity: '1',
    pickupLocation: null,
    destinationLocation: null,
  })

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
    setMessage('')
  }

  const handleSubmit = async (event) => {
  event.preventDefault()

  setError('')
  setMessage('')

  const {
    from,
    to,
    date,
    time,
    vehicle,
    price,
    seatCapacity,
    pickupLocation,
    destinationLocation,
  } = form

  if (
    !from.trim() ||
    !to.trim() ||
    !date ||
    !time ||
    !vehicle.trim() ||
    price === ''
  ) {
    setError('Please complete all the fields.')
    return
  }

  if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
    setError('Pickup and destination must be different.')
    return
  }

  if (Boolean(pickupLocation) !== Boolean(destinationLocation)) {
    setError('Select both pickup and destination map locations, or clear both.')
    return
  }

  const amount = Number(price)
  const passengerCapacity = Number(seatCapacity)

  if (!Number.isFinite(amount) || amount < 0) {
    setError('Please enter a valid contribution amount.')
    return
  }
  if (
    !Number.isInteger(passengerCapacity) ||
    passengerCapacity < 1 ||
    passengerCapacity > 1
  ) {
    setError('Passenger capacity must be 1 for a two-wheeler ride.')
    return
  }

  // Interpret the selected date and time in the user's local timezone.
  const departure = new Date(`${date}T${time}`)

  if (Number.isNaN(departure.getTime()) || departure <= new Date()) {
    setError('Please choose a future travel date and time.')
    return
  }

  setLoading(true)

  try {
    const response = await fetch(`${API_BASE_URL}/api/rides`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: from.trim(),
        to: to.trim(),
        departureAt: departure.toISOString(),
        vehicle: vehicle.trim(),
        price: amount,
        seatCapacity: passengerCapacity,
        ...(pickupLocation && destinationLocation
          ? { pickupLocation, destinationLocation }
          : {}),
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setError(data.message || 'Unable to publish your ride.')
      return
    }

    setMessage('Ride published successfully!')

    setForm({
      from: '',
      to: '',
      date: '',
      time: '',
      vehicle: '',
      price: '',
      seatCapacity: '1',
      pickupLocation: null,
      destinationLocation: null,
    })
  } catch {
    setError('Unable to connect to the server. Please try again.')
  } finally {
    setLoading(false)
  }
}

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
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
              Offer a Ride
            </h1>
            <p className="mt-1 text-sm text-muted">
              Share your journey with someone travelling your way.
            </p>
          </div>
        </header>

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          {/* Form */}
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            {/* Find / offer control */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f3eff9] p-1">
              <Link
                to="/rides/find"
                className="rounded-xl px-3 py-3 text-center text-sm font-semibold text-muted transition hover:text-primary"
              >
                Find a Ride
              </Link>

              <span
                aria-current="page"
                className="rounded-xl bg-primary px-3 py-3 text-center text-sm font-semibold text-white"
              >
                Offer a Ride
              </span>
            </div>

            <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="from"
                  className="mb-2 block text-sm font-semibold text-heading"
                >
                  From
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                  <MapPin size={19} className="shrink-0 text-success" />
                  <input
                    id="from"
                    name="from"
                    value={form.from}
                    onChange={handleChange}
                    placeholder="Enter pickup location"
                    className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="to"
                  className="mb-2 block text-sm font-semibold text-heading"
                >
                  To
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                  <Navigation size={19} className="shrink-0 text-pink-500" />
                  <input
                    id="to"
                    name="to"
                    value={form.to}
                    onChange={handleChange}
                    placeholder="Enter destination"
                    className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                  />
                </div>
              </div>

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
                    setForm((previous) => ({
                      ...previous,
                      pickupLocation,
                      destinationLocation,
                    }))
                  }
                />
              </Suspense>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="date"
                    className="mb-2 block text-sm font-semibold text-heading"
                  >
                    Travel Date
                  </label>

                  <div className="flex items-center gap-2 rounded-xl border border-border px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                    <CalendarDays size={18} className="shrink-0 text-primary" />
                    <input
                      id="date"
                      name="date"
                      type="date"
                      value={form.date}
                      onChange={handleChange}
                      className="min-w-0 w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="time"
                    className="mb-2 block text-sm font-semibold text-heading"
                  >
                    Departure Time
                  </label>

                  <div className="flex items-center gap-2 rounded-xl border border-border px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                    <Clock3 size={18} className="shrink-0 text-primary" />
                    <input
                      id="time"
                      name="time"
                      type="time"
                      value={form.time}
                      onChange={handleChange}
                      className="min-w-0 w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vehicle"
                  className="mb-2 block text-sm font-semibold text-heading"
                >
                  Vehicle
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                  <Bike size={19} className="shrink-0 text-primary" />
                  <input
                    id="vehicle"
                    name="vehicle"
                    value={form.vehicle}
                    onChange={handleChange}
                    placeholder="For example, Honda Activa"
                    className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="price"
                  className="mb-2 block text-sm font-semibold text-heading"
                >
                  Contribution per seat
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                  <IndianRupee size={19} className="shrink-0 text-primary" />
                  <input
                    id="price"
                    name="price"
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="Enter amount"
                    className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="seatCapacity"
                  className="mb-2 block text-sm font-semibold text-heading"
                >
                  Passenger capacity
                </label>
                <input
                  id="seatCapacity"
                  name="seatCapacity"
                  type="number"
                  min="1"
                  max="1"
                  step="1"
                  value={form.seatCapacity}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-border bg-white px-4 py-3.5 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-purple-100"
                />
                <p className="mt-1 text-xs text-muted">
                  Maximum 1 passenger per two-wheeler ride.
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              {message && (
                <p
                  role="status"
                  className="rounded-xl bg-lavender px-4 py-3 text-sm text-primary-dark"
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-[#8b20ef] to-[#5000b8] px-5 py-4 font-semibold text-white shadow-lg shadow-purple-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Publishing...' : 'Publish Ride'}
              </button>
            </form>
          </section>

          {/* Information card */}
          <aside className="space-y-5">
            <section className="rounded-3xl bg-[#e0f8e5] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-success">
                <ShieldCheck size={24} />
              </div>

              <h2 className="mt-5 text-lg font-bold text-heading">
                Ride safely
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted">
                Wear a helmet, follow traffic rules, and make sure your
                passenger has a suitable helmet too.
              </p>
            </section>

            <section className="rounded-3xl bg-lavender p-6">
              <h2 className="text-lg font-bold text-heading">
                Driver verification
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted">
                Driver and vehicle verification will be required before
                publishing rides once that feature is integrated.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default OfferRide