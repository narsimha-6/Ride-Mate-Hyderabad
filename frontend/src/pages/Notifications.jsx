import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

function formatCreatedAt(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function safeInternalLink(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    ? value
    : '/notifications'
}

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadNotifications() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/notifications`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load notifications.')
        }
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadNotifications()
    return () => controller.abort()
  }, [refreshKey])

  const updateNotifications = useCallback(async (url) => {
    setUpdating(true)
    setError('')
    try {
      const response = await fetch(url, {
        method: 'PATCH',
        credentials: 'include',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Unable to update notifications.')
      }
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setUpdating(false)
    }
  }, [])

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              aria-label="Back to dashboard"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-lavender"
            >
              <ArrowLeft size={21} />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-heading sm:text-3xl">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-muted">
                {unreadCount} unread
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateNotifications(`${API_BASE_URL}/api/notifications/read-all`)}
            disabled={updating || unreadCount === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck size={17} />
            Mark all read
          </button>
        </header>

        {error && (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {loading && (
          <p className="rounded-2xl bg-white p-6 text-muted">Loading notifications...</p>
        )}
        {!loading && !error && notifications.length === 0 && (
          <section className="rounded-3xl border border-border bg-white px-6 py-12 text-center">
            <Bell className="mx-auto text-primary" size={28} />
            <h2 className="mt-3 font-bold text-heading">You’re all caught up</h2>
            <p className="mt-2 text-sm text-muted">
              Booking updates and ride requests will appear here.
            </p>
          </section>
        )}
        {!loading && notifications.length > 0 && (
          <section aria-label="Your notifications" className="space-y-3">
            {notifications.map((notification) => (
              <article
                key={notification._id}
                className={`rounded-2xl border bg-white p-5 shadow-sm ${
                  notification.readAt ? 'border-border' : 'border-primary/30'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-heading">{notification.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-muted">
                      {notification.message}
                    </p>
                    <time
                      className="mt-2 block text-xs text-muted"
                      dateTime={notification.createdAt}
                    >
                      {formatCreatedAt(notification.createdAt)}
                    </time>
                  </div>
                  {!notification.readAt && (
                    <span className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-primary">
                      New
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to={safeInternalLink(notification.link)}
                    onClick={() => {
                      if (!notification.readAt) {
                        updateNotifications(
                          `${API_BASE_URL}/api/notifications/${encodeURIComponent(notification._id)}/read`,
                        )
                      }
                    }}
                    className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white"
                  >
                    View
                  </Link>
                  {!notification.readAt && (
                    <button
                      type="button"
                      onClick={() =>
                        updateNotifications(
                          `${API_BASE_URL}/api/notifications/${encodeURIComponent(notification._id)}/read`,
                        )
                      }
                      disabled={updating}
                      className="rounded-lg border border-border px-3 py-2 text-sm font-semibold text-muted disabled:opacity-50"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  )
}

export default Notifications
