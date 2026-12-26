import { useState } from 'react'
import {
  ArrowLeft,
  Bike,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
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

  const name = form.name.trim()
  const email = form.email.trim()
  const mobile = form.mobile.trim()

  setError('')
  setMessage('')

  // Validate before starting the API request
  if (
    !name ||
    !email ||
    !mobile ||
    !form.password ||
    !form.confirmPassword
  ) {
    setError('Please complete all the fields.')
    return
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError('Please enter a valid email address.')
    return
  }

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    setError('Please enter a valid 10-digit Indian mobile number.')
    return
  }

  if (form.password.length < 8) {
    setError('Password must contain at least 8 characters.')
    return
  }

  if (form.password !== form.confirmPassword) {
    setError('Passwords do not match.')
    return
  }

  setLoading(true)

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        mobile,
        password: form.password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setError(data.message || 'Registration failed. Please try again.')
      return
    }

    setMessage('Account created successfully! You can now log in.')

    setForm({
      name: '',
      email: '',
      mobile: '',
      password: '',
      confirmPassword: '',
    })
  } catch {
    setError('Unable to connect to the server. Please try again.')
  } finally {
    setLoading(false)
  }
}

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-md">
        {/* Back button */}
        <Link
          to="/login"
          aria-label="Back to login"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm transition hover:bg-lavender"
        >
          <ArrowLeft size={20} />
        </Link>

        <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm sm:p-8">
          {/* Branding */}
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b20ef] to-[#4c00b0] text-white shadow-lg shadow-purple-200">
              <Bike size={34} />
            </div>

            <p className="mt-3 text-xl font-bold text-heading">RideMate</p>

            <p className="mt-1 text-xs font-semibold tracking-wide text-primary">
              HYDERABAD
            </p>
          </div>

          <div className="mt-8">
            <h1 className="text-2xl font-bold text-heading">
              Create your account
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">
              Join RideMate and start sharing your journey.
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {/* Full name */}
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-semibold text-heading"
              >
                Full name
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                <UserRound size={19} className="shrink-0 text-muted" />

                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-heading"
              >
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                <Mail size={19} className="shrink-0 text-muted" />

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  autoComplete="email"
                  className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                />
              </div>
            </div>

            {/* Mobile */}
            <div>
              <label
                htmlFor="mobile"
                className="mb-2 block text-sm font-semibold text-heading"
              >
                Mobile number
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                <Phone size={19} className="shrink-0 text-muted" />

                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="Enter 10-digit mobile number"
                  autoComplete="tel-national"
                  className="w-full bg-transparent py-3.5 text-sm text-heading outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-heading"
              >
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                <LockKeyhole size={19} className="shrink-0 text-muted" />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  className="w-full min-w-0 bg-transparent py-3.5 text-sm text-heading outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="shrink-0 text-muted hover:text-primary"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Confirm password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold text-heading"
              >
                Confirm password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
                <LockKeyhole size={19} className="shrink-0 text-muted" />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  className="w-full min-w-0 bg-transparent py-3.5 text-sm text-heading outline-none"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  aria-pressed={showConfirmPassword}
                  className="shrink-0 text-muted hover:text-primary"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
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
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-primary hover:underline"
            >
              Log in
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}

export default Register