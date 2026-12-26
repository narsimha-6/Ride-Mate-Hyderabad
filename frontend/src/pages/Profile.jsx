import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Bike,
  Check,
  LockKeyhole,
  Mail,
  Pencil,
  Phone,
  Ticket,
  UserRound,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

const emptyProfile = { name: '', email: '', mobile: '' }

function Profile() {
  const [profile, setProfile] = useState(emptyProfile)
  const [draft, setDraft] = useState(emptyProfile)
  const [rides, setRides] = useState([])
  const [bookings, setBookings] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
  })

  useEffect(() => {
    const controller = new AbortController()
    async function loadProfile() {
      try {
        const [profileResponse, ridesResponse, bookingsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/auth/me`, {
            credentials: 'include',
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/api/rides/mine`, {
            credentials: 'include',
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/api/bookings/mine`, {
            credentials: 'include',
            signal: controller.signal,
          }),
        ])
        const [profileData, ridesData, bookingsData] = await Promise.all([
          profileResponse.json(),
          ridesResponse.json(),
          bookingsResponse.json(),
        ])
        if (!profileResponse.ok) throw new Error(profileData.message || 'Unable to load your profile.')
        if (!ridesResponse.ok) throw new Error(ridesData.message || 'Unable to load your published rides.')
        if (!bookingsResponse.ok) throw new Error(bookingsData.message || 'Unable to load your booking history.')

        setProfile(profileData.user)
        setDraft(profileData.user)
        setRides(ridesData.rides)
        setBookings(bookingsData.bookings)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadProfile()
    return () => controller.abort()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
    setError('')
    setMessage('')
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: draft.name.trim(),
          email: draft.email.trim(),
          mobile: draft.mobile.trim(),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update your profile.')
      setProfile(data.user)
      setDraft(data.user)
      setIsEditing(false)
      setMessage(data.message)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/password`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordForm),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to change your password.')
      setPasswordForm({ currentPassword: '', newPassword: '' })
      setMessage(data.message)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    }
  }

  const handleCancel = () => {
    setDraft(profile)
    setIsEditing(false)
    setError('')
    setMessage('')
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
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">My Profile</h1>
            <p className="mt-1 text-sm text-muted">Manage your RideMate details.</p>
          </div>
        </header>

        {error && (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mb-5 rounded-xl bg-lavender px-4 py-3 text-sm text-primary-dark">
            {message}
          </p>
        )}
        {loading ? (
          <p className="rounded-2xl bg-white p-6 text-muted">Loading your profile...</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_1.5fr] md:items-start">
            <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-lavender text-3xl font-bold text-primary">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="mt-4 break-words text-xl font-bold text-heading">{profile.name}</h2>
              <p className="mt-1 break-all text-sm text-muted">{profile.email}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#e0f8e5] px-4 py-2 text-xs font-semibold text-success">
                <UserRound size={15} /> RideMate member
              </div>
              <div className="my-6 h-px bg-border" />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="flex items-center justify-center gap-1 text-lg font-bold text-heading">
                    <Bike size={18} className="text-primary" /> {rides.length}
                  </p>
                  <Link to="/rides/mine" className="mt-1 inline-block text-xs text-primary hover:underline">
                    Published rides
                  </Link>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 text-lg font-bold text-heading">
                    <Ticket size={17} className="text-primary" /> {bookings.length}
                  </p>
                  <Link to="/bookings" className="mt-1 inline-block text-xs text-primary hover:underline">
                    Booking history
                  </Link>
                </div>
              </div>
            </section>

            <div className="space-y-5">
              <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-heading">Personal details</h2>
                    <p className="mt-1 text-xs text-muted">Your account information</p>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(profile)
                        setIsEditing(true)
                        setError('')
                        setMessage('')
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-lavender"
                    >
                      <Pencil size={15} /> Edit
                    </button>
                  )}
                </div>

                <form className="mt-6 space-y-4" onSubmit={handleSave}>
                  <label className="block text-sm font-semibold text-heading" htmlFor="name">
                    <span className="mb-2 flex items-center gap-2"><UserRound size={16} className="text-primary" /> Full name</span>
                    <input
                      id="name"
                      name="name"
                      required
                      maxLength={100}
                      value={draft.name}
                      onChange={handleChange}
                      disabled={!isEditing || saving}
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal text-heading outline-none focus:border-primary focus:ring-2 focus:ring-purple-100 disabled:bg-gray-50 disabled:text-gray-600"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-heading" htmlFor="email">
                    <span className="mb-2 flex items-center gap-2"><Mail size={16} className="text-primary" /> Email</span>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={draft.email}
                      onChange={handleChange}
                      disabled={!isEditing || saving}
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal text-heading outline-none focus:border-primary focus:ring-2 focus:ring-purple-100 disabled:bg-gray-50 disabled:text-gray-600"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-heading" htmlFor="mobile">
                    <span className="mb-2 flex items-center gap-2"><Phone size={16} className="text-primary" /> Mobile number</span>
                    <input
                      id="mobile"
                      name="mobile"
                      type="tel"
                      pattern="[6-9][0-9]{9}"
                      required
                      value={draft.mobile}
                      onChange={handleChange}
                      disabled={!isEditing || saving}
                      className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-normal text-heading outline-none focus:border-primary focus:ring-2 focus:ring-purple-100 disabled:bg-gray-50 disabled:text-gray-600"
                    />
                  </label>
                  {isEditing && (
                    <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
                      >
                        <Check size={17} /> {saving ? 'Saving...' : 'Save changes'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancel}
                        disabled={saving}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold text-heading transition hover:bg-gray-50"
                      >
                        <X size={17} /> Cancel
                      </button>
                    </div>
                  )}
                </form>
              </section>

              <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-2">
                  <LockKeyhole size={19} className="text-primary" />
                  <h2 className="text-lg font-bold text-heading">Change password</h2>
                </div>
                <form className="mt-5 space-y-4" onSubmit={handlePasswordChange}>
                  <label className="block text-sm font-semibold text-heading" htmlFor="currentPassword">
                    Current password
                    <input
                      id="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      minLength={8}
                      required
                      value={passwordForm.currentPassword}
                      onChange={(event) => setPasswordForm((form) => ({ ...form, currentPassword: event.target.value }))}
                      className="mt-2 w-full rounded-xl border border-border px-4 py-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-heading" htmlFor="newPassword">
                    New password
                    <input
                      id="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      value={passwordForm.newPassword}
                      onChange={(event) => setPasswordForm((form) => ({ ...form, newPassword: event.target.value }))}
                      className="mt-2 w-full rounded-xl border border-border px-4 py-3 text-sm font-normal"
                    />
                  </label>
                  <button type="submit" className="w-full rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary hover:bg-lavender">
                    Update password
                  </button>
                </form>
              </section>

              <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-heading">Recent activity</h2>
                  <Link to="/bookings" className="text-sm font-semibold text-primary hover:underline">View bookings</Link>
                </div>
                {rides.length === 0 && bookings.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">Your rides and booking history will appear here.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {rides.slice(0, 3).map((ride) => (
                      <li key={ride._id} className="rounded-xl bg-background px-4 py-3 text-sm">
                        <span className="font-semibold text-heading">Published: {ride.from} → {ride.to}</span>
                        <span className="mt-1 block text-xs text-muted">{ride.displayStatus}</span>
                      </li>
                    ))}
                    {bookings.slice(0, 3).map((booking) => (
                      <li key={booking._id} className="rounded-xl bg-background px-4 py-3 text-sm">
                        <span className="font-semibold text-heading">
                          Booking: {booking.ride ? `${booking.ride.from} → ${booking.ride.to}` : 'Ride unavailable'}
                        </span>
                        <span className="mt-1 block text-xs capitalize text-muted">{booking.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

export default Profile
