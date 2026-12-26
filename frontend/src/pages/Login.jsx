import { useState } from 'react'
import {
  ArrowLeft,
  Bike,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from 'lucide-react'
import { Link ,useNavigate} from 'react-router-dom'
import { API_BASE_URL } from '../api'

function Login() {
  const navigate = useNavigate()
const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  })
  const [message, setMessage] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setMessage('')
  }

  const handleSubmit = async (event) => {
  event.preventDefault()
  setMessage('')

  if (!formData.identifier.trim() || !formData.password) {
    setMessage('Please enter your email or mobile number and password.')
    return
  }

  setLoading(true)

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        identifier: formData.identifier.trim(),
        password: formData.password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setMessage(data.message || 'Login failed. Please try again.')
      return
    }

    navigate('/dashboard')
  } catch {
    setMessage('Unable to connect to the server. Please try again.')
  } finally {
    setLoading(false)
  }
}

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-white">
      {/* Back button */}
      <div className="relative z-10 mx-auto w-full max-w-md px-6 pt-7">
        <Link
          to="/"
          aria-label="Back to onboarding"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-lavender text-primary transition hover:bg-purple-200"
        >
          <ArrowLeft size={20} />
        </Link>
      </div>

      {/* Login form */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-44 pt-5 sm:px-8">
        {/* Logo */}
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#8b20ef] to-[#4c00b0] text-white shadow-lg shadow-purple-200">
            <Bike size={43} strokeWidth={1.8} />
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-heading">
            RideMate
          </h1>

          <p className="mt-1 text-sm font-semibold tracking-wide text-primary">
            HYDERABAD
          </p>
        </div>

        <div className="mt-10">
          <h2 className="text-2xl font-bold text-heading">Welcome Back</h2>

          <p className="mt-2 text-sm text-muted">
            Log in to continue your journey.
          </p>
        </div>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          {/* Email or mobile */}
          <div>
            <label
              htmlFor="identifier"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Mobile Number or Email
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
              <Mail size={19} className="shrink-0 text-muted" />

              <input
                id="identifier"
                name="identifier"
                type="text"
                value={formData.identifier}
                onChange={handleChange}
                placeholder="Enter mobile number or email"
                autoComplete="username"
                className="w-full bg-transparent py-3.5 text-sm text-heading outline-none placeholder:text-gray-400"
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

            <div className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-purple-100">
              <LockKeyhole size={19} className="shrink-0 text-muted" />

              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full bg-transparent py-3.5 text-sm text-heading outline-none placeholder:text-gray-400"
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="text-muted hover:text-primary"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={() =>
                setMessage('Password recovery will be available later.')
              }
              className="text-sm font-semibold text-primary hover:underline"
            >
              Forgot password?
            </button>
          </div>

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
            className="w-full rounded-xl bg-gradient-to-r from-[#8b20ef] to-[#5000b8] px-5 py-3.5 font-semibold text-white shadow-lg shadow-purple-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-sm text-muted">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Google login */}
        <button
          type="button"
          onClick={() => setMessage('Google login will be connected later.')}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-white px-5 py-3.5 text-sm font-semibold text-heading transition hover:bg-gray-50"
        >
          <span className="text-lg font-bold text-[#4285F4]">G</span>
          Continue with Google
        </button>
          <Link
            to="/dashboard"
            className="mt-5 block text-center text-sm font-semibold text-primary hover:underline"
            >
            Preview dashboard
            </Link>
        <p className="mt-7 text-center text-sm text-muted">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
            >
            Sign up
            </Link>
        </p>
      </div>

      {/* Decorative Hyderabad-inspired skyline */}
      <svg
        aria-hidden="true"
        viewBox="0 0 500 140"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-32 w-full sm:h-36"
      >
        <path
          d="M0 115h35V90h18V76h7v14h18v25h35V80h13V65h8V55h8v10h8v15h13v35h24V70h12V57h8V43h8V31h7v12h8v14h8v13h12v45h20V90h15V75h7v15h15v25h30V80h13V65h8V55h8v10h8v15h13v35h35V90h18V76h7v14h18v25h35v25H0z"
          fill="#ede5fa"
        />
        <path
          d="M0 128h62v-12h38v12h52v-18h18v-12h8v12h18v18h42V96h10V84h7V70h7V55h6v15h7v14h7v12h10v32h42v-18h18v-12h8v12h18v18h52v-12h38v12h62v12H0z"
          fill="#cbb1ef"
        />
      </svg>
    </main>
  )
}

export default Login