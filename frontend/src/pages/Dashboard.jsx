import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Bell,
  Bike,
  CalendarDays,
  CircleHelp,
  House,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Ticket,
  UserRound,
} from 'lucide-react'
import { Link, NavLink ,useNavigate} from 'react-router-dom'
import { API_BASE_URL } from '../api'

const navigation = [
  { label: 'Home', icon: House, path: '/dashboard' },
  { label: 'Rides', icon: Bike, path: '/rides/find' },
  { label: 'My Rides', icon: Bike, path: '/rides/mine' },
  { label: 'Bookings', icon: Ticket, path: '/bookings' },
  { label: 'Profile', icon: UserRound, path: '/profile' },
]

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
        <Bike size={25} />
      </span>

      <span className="leading-tight">
        <span className="block text-xl font-bold text-heading">
          RideMate
        </span>
        <span className="block text-xs font-semibold text-primary">
          HYDERABAD
        </span>
      </span>
    </Link>
  )
}

function ActionCard({ title, description, icon: Icon, variant, to }) {
  const isFind = variant === 'find'

  return (
    <Link
      to={to}
      className={`group flex min-h-44 flex-col rounded-3xl p-5 transition hover:-translate-y-1 sm:min-h-52 sm:p-7 ${
        isFind ? 'bg-lavender' : 'bg-offer'
      }`}
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          isFind
            ? 'bg-[#d9c5f5] text-primary'
            : 'bg-[#c3efd0] text-success'
        }`}
      >
        <Icon size={25} />
      </span>

      <div className="mt-5 flex items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-heading sm:text-xl">
            {title}
          </h2>
          <p className="mt-2 max-w-52 text-xs leading-5 text-muted sm:text-sm">
            {description}
          </p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
            isFind ? 'bg-primary' : 'bg-success'
          }`}
        >
          <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  )
}

function UpcomingRide() {
  return (
    <div className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-heading">
          <CalendarDays size={18} className="text-primary" />
          Fri, 24 Jan · 9:00 AM
        </div>

        <span className="rounded-full bg-[#e0f8e5] px-3 py-1 text-xs font-semibold text-success">
          Confirmed
        </span>
      </div>

      <div className="my-5 h-px bg-border" />

      <div className="flex gap-4">
        <div aria-hidden="true" className="flex w-4 flex-col items-center py-1">
          <span className="h-3 w-3 rounded-full bg-success" />
          <span className="my-1 h-8 border-l-2 border-dashed border-gray-300" />
          <span className="h-3 w-3 rounded-full bg-pink-500" />
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-xs text-muted">Pickup</p>
            <p className="mt-1 font-semibold text-heading">Miyapur</p>
          </div>

          <div>
            <p className="text-xs text-muted">Destination</p>
            <p className="mt-1 font-semibold text-heading">Gachibowli</p>
          </div>
        </div>
      </div>

      <div className="my-5 h-px bg-border" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-lavender font-bold text-primary">
            RK
          </div>

          <div>
            <p className="text-sm font-semibold text-heading">Rahul K.</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              4.8 · Driver
            </p>
          </div>
        </div>

        <Link
          to="/rides/1"
          className="rounded-xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-lavender"
        >
          View Details
        </Link>
      </div>
    </div>
  )
}

function Dashboard() {
  const navigate = useNavigate()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCurrentUser() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          credentials: 'include',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Unable to verify dashboard access.')
        const data = await response.json()
        setIsAdmin(data.user.role === 'admin')
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error(error.message)
        }
      }
    }

    loadCurrentUser()
    return () => controller.abort()
  }, [])

const handleLogout = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok) {
      window.alert('Unable to log out. Please try again.')
      return
    }

    navigate('/login', { replace: true })
  } catch {
    window.alert('Unable to connect to the server.')
  }
}
  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-white px-5 py-7 lg:flex">
        <Brand />

        <p className="mb-3 mt-12 px-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Menu
        </p>

        <nav aria-label="Desktop navigation" className="space-y-2">
          {navigation.map(({ label, icon: Icon, path }) => (
            <NavLink
              key={label}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-muted hover:bg-lavender hover:text-primary'
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2">
          <div className="flex items-center gap-3 rounded-xl bg-lavender px-4 py-4">
            <ShieldCheck size={23} className="shrink-0 text-primary" />
            <p className="text-xs leading-5 text-heading">
              Keep safety in mind on every journey.
            </p>
          </div>

          <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-muted hover:text-primary"
            >
              <LogOut size={19} />
              Logout
            </button>
        </div>
      </aside>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-8 lg:ml-64 lg:px-10 lg:pb-10">
        {/* Header */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#dcc9f5] font-bold text-primary sm:h-14 sm:w-14">
              N
            </div>

            <div>
              <h1 className="text-xl font-bold text-heading sm:text-2xl">
                Hi, Narsimha 👋
              </h1>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                Commute smarter in Hyderabad
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                aria-label="Admin dashboard"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-white text-primary hover:bg-lavender"
              >
                <ShieldCheck size={20} />
              </Link>
            )}
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-white text-heading hover:bg-lavender"
            >
              <Bell size={20} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-white text-heading hover:bg-lavender lg:hidden"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <div className="my-7 h-px bg-border" />

        <section aria-label="Ride actions">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-heading sm:text-xl">
              Where are you headed?
            </h2>
            <p className="mt-1 text-sm text-muted">
              Choose how you want to travel today.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
            <ActionCard
              title="Find a Ride"
              description="Search for a bike ride to your destination."
              icon={Search}
              variant="find"
              to="/rides/find"
            />

            <ActionCard
              title="Offer a Ride"
              description="Share your bike and fill your empty seat."
              icon={Bike}
              variant="offer"
              to="/rides/offer"
            />
          </div>
        </section>

        <div className="mt-9 grid gap-7 xl:grid-cols-[1.5fr_1fr]">
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-heading sm:text-xl">
                Your Upcoming Ride
              </h2>

              <Link
                to="/bookings"
                className="text-sm font-semibold text-primary hover:underline"
              >
                View All
              </Link>
            </div>

            <UpcomingRide />
          </section>

          <section className="rounded-3xl bg-[#f0e8fc] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary">
              <MapPin size={24} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-heading">
              Better journeys together
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              Find commuters travelling along your route and make your daily
              journey more affordable.
            </p>

            <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary">
              <CircleHelp size={18} />
              Ride safely, every time.
            </div>
          </section>
        </div>
      </main>

      {/* Mobile and tablet bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] lg:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {navigation.map(({ label, icon: Icon, path }) => (
            <NavLink
              key={label}
              to={path}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 px-2 text-xs font-medium ${
                  isActive ? 'text-primary' : 'text-muted'
                }`
              }
            >
              <Icon size={21} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default Dashboard