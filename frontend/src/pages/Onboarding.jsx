import {
  ArrowRight,
  Bike,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'

function Onboarding() {
  return (
    <main className="min-h-screen bg-[#f8f7fc]">
      {/* Header: visible on tablet and desktop */}
      <header className="mx-auto hidden max-w-7xl items-center justify-between px-6 py-5 md:flex lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
            <Bike size={25} />
          </span>

          <span className="leading-tight">
            <span className="block text-xl font-bold text-heading">
              RideMate
            </span>
            <span className="block text-sm font-semibold text-primary">
              Hyderabad
            </span>
          </span>
        </Link>

        <Link
          to="/login"
          className="rounded-xl border border-primary px-6 py-2.5 text-sm font-semibold text-primary transition hover:bg-lavender"
        >
          Login
        </Link>
      </header>

      {/* Image and content */}
      <section className="mx-auto flex min-h-screen max-w-7xl flex-col overflow-hidden bg-white md:mx-6 md:min-h-[600px] md:flex-row md:rounded-[2rem] md:shadow-xl lg:mx-auto">
        {/* Hero image */}
        <div className="relative h-[50vh] min-h-[320px] w-full overflow-hidden bg-lavender md:h-auto md:min-h-[600px] md:w-1/2">
          <img
            src="/images/onboarding.png"
            alt="Two helmet-wearing commuters on a motorcycle near Charminar"
            className="h-full w-full object-cover object-center md:absolute md:inset-0"
          />

          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25" />

          {/* Logo: visible on mobile */}
          <Link
            to="/"
            className="absolute left-4 top-5 flex items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 shadow-sm backdrop-blur-sm sm:left-6 md:hidden"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Bike size={23} />
            </span>

            <span className="leading-tight">
              <span className="block text-base font-bold text-heading">
                RideMate
              </span>
              <span className="block text-xs font-semibold text-primary">
                Hyderabad
              </span>
            </span>
          </Link>
        </div>

        {/* Text content */}
        <div className="flex w-full flex-1 flex-col justify-center px-6 py-9 sm:px-10 md:w-1/2 md:px-10 md:py-12 lg:px-16">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-lavender px-4 py-2 text-xs font-semibold text-primary">
            <MapPin size={15} />
            MADE FOR HYDERABAD
          </div>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-heading sm:text-5xl lg:text-6xl">
            Share Your Ride,
            <span className="mt-1 block text-primary">
              Save Your Cost.
            </span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-7 text-muted sm:text-base">
            Connect with fellow commuters travelling along your route. Share
            your journey and make everyday travel more affordable.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-sm font-medium text-heading">
            <span className="inline-flex items-center gap-2 rounded-full bg-lavender px-3 py-2">
              <ShieldCheck size={16} className="text-primary" />
              Safety focused
            </span>

            <span className="inline-flex items-center gap-2 rounded-full bg-offer px-3 py-2">
              <Wallet size={16} className="text-success" />
              Share costs
            </span>
          </div>

          <Link
            to="/login"
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8b20ef] to-[#5000b8] px-6 py-4 text-base font-semibold text-white shadow-lg shadow-purple-200 transition hover:opacity-90 sm:max-w-sm"
          >
            Get Started
            <ArrowRight size={20} />
          </Link>

          <p className="mt-5 text-sm text-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-primary hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Onboarding