import { useState } from 'react'
import {
  ArrowDownUp,
  ArrowLeft,
  Bike,
  CalendarDays,
  Clock3,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

function RoutePreview({ from, to }) {
  return (
    <div className="relative min-h-56 overflow-hidden rounded-2xl bg-[#eeeaf4]">
      {/* Decorative streets */}
      <svg
        aria-hidden="true"
        viewBox="0 0 500 240"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <rect width="500" height="240" fill="#eeeaf4" />

        <g stroke="#ffffff" strokeWidth="13">
          <path d="M-20 45 L520 95" />
          <path d="M-20 175 L520 125" />
          <path d="M95 -20 L155 260" />
          <path d="M290 -20 L240 260" />
          <path d="M420 -20 L375 260" />
        </g>

        <path
          d="M95 175 C145 155 140 95 205 105 S305 175 365 115 S420 70 450 65"
          fill="none"
          stroke="#6d0ddc"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="9 5"
        />

        <circle cx="95" cy="175" r="11" fill="#16a34a" stroke="white" strokeWidth="4" />
        <circle cx="450" cy="65" r="11" fill="#ec4899" stroke="white" strokeWidth="4" />
      </svg>

      <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 px-4 py-3 text-xs shadow-sm backdrop-blur-sm">
        <p className="font-semibold text-heading">
          {from || 'Pickup'} → {to || 'Destination'}
        </p>
        <p className="mt-1 text-muted">Illustrative route preview</p>
      </div>
    </div>
  )
}

function FindRide() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    from: 'Miyapur',
    to: 'Gachibowli',
    date: '',
    time: '',
  })

  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  const handleSwap = () => {
    setForm((previous) => ({
      ...previous,
      from: previous.to,
      to: previous.from,
    }))
  }

  const handleSearch = (event) => {
    event.preventDefault()

    if (!form.from.trim() || !form.to.trim() || !form.date || !form.time) {
      setError('Please enter your locations, travel date, and preferred time.')
      return
    }

    if (form.from.trim().toLowerCase() === form.to.trim().toLowerCase()) {
      setError('Pickup and destination must be different.')
      return
    }

    navigate('/rides/search', { state: { search: form } })
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-7 flex items-center gap-4">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-heading shadow-sm transition hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">
              Find a Ride
            </h1>
            <p className="mt-1 text-sm text-muted">
              Find someone travelling your way.
            </p>
          </div>
        </header>

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          {/* Search form */}
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            {/* Find / offer control */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f3eff9] p-1">
              <span
                aria-current="page"
                className="rounded-xl bg-primary px-3 py-3 text-center text-sm font-semibold text-white"
              >
                Find a Ride
              </span>

              <Link
                to="/rides/offer"
                className="rounded-xl px-3 py-3 text-center text-sm font-semibold text-muted transition hover:text-primary"
              >
                Offer a Ride
              </Link>
            </div>

            <form className="mt-7 space-y-5" onSubmit={handleSearch}>
              {/* Locations */}
              <div className="relative space-y-4">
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
                      className="w-full bg-transparent py-3.5 pr-10 text-sm text-heading outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap pickup and destination"
                  className="absolute right-3 top-[70px] z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-primary shadow-sm transition hover:bg-lavender"
                >
                  <ArrowDownUp size={19} />
                </button>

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
                      className="w-full bg-transparent py-3.5 pr-10 text-sm text-heading outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Date and time */}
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
                    Preferred Time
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

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8b20ef] to-[#5000b8] px-5 py-4 font-semibold text-white shadow-lg shadow-purple-200 transition hover:opacity-90"
              >
                <Search size={19} />
                Search Rides
              </button>
            </form>
          </section>

          {/* Route preview */}
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-primary">
                <Bike size={22} />
              </span>

              <div>
                <h2 className="font-bold text-heading">Your route</h2>
                <p className="mt-1 text-xs text-muted">
                  A preview of your journey
                </p>
              </div>
            </div>

            <RoutePreview from={form.from} to={form.to} />

            <p className="mt-4 text-xs leading-5 text-muted">
              This is a sample illustration. We’ll integrate a real map later.
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}

export default FindRide