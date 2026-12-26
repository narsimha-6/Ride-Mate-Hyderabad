import { useEffect, useState } from 'react'
import { ArrowLeft, Search, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../api'

function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState('')
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadUsers() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page) })
      if (appliedSearch) params.set('search', appliedSearch)
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/admin/users?${params.toString()}`,
          { credentials: 'include', signal: controller.signal },
        )
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Unable to load users.')
        setUsers(data.users)
        setPageSize(data.pageSize)
        setTotalCount(data.totalCount)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadUsers()
    return () => controller.abort()
  }, [page, appliedSearch, refreshKey])

  const handleSearch = (event) => {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(search.trim())
  }

  const toggleUserStatus = async (user) => {
    setUpdatingId(user._id)
    setError('')
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/users/${encodeURIComponent(user._id)}/status`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive: !user.isActive }),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update this user.')
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the server.')
    } finally {
      setUpdatingId('')
    }
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 flex items-center gap-4">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-lavender"
          >
            <ArrowLeft size={21} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-3xl">Admin dashboard</h1>
            <p className="mt-1 text-sm text-muted">Manage RideMate user access.</p>
          </div>
        </header>

        <section className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-heading">Users</h2>
              <p className="mt-1 text-sm text-muted">
                {totalCount} accounts · Admin accounts are protected from changes here.
              </p>
            </div>
            <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
              <label className="sr-only" htmlFor="user-search">Search users</label>
              <input
                id="user-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                maxLength={100}
                placeholder="Name, email, or mobile"
                className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2.5 text-sm sm:w-72"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Search size={16} />
                Search
              </button>
            </form>
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {loading && <p className="py-8 text-center text-sm text-muted">Loading users...</p>}
          {!loading && !error && users.length === 0 && (
            <p className="rounded-2xl bg-background p-6 text-center text-sm text-muted">
              No users match this search.
            </p>
          )}
          {!loading && users.length > 0 && (
            <ul className="divide-y divide-border" aria-label="User accounts">
              {users.map((user) => (
                <li
                  key={user._id}
                  className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lavender text-primary">
                      {user.role === 'admin' ? <ShieldCheck size={19} /> : <UserRound size={19} />}
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-heading">{user.name}</p>
                      <p className="break-all text-sm text-muted">{user.email} · {user.mobile}</p>
                      <p className="mt-1 text-xs capitalize text-muted">
                        {user.role} · {user.isActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleUserStatus(user)}
                    disabled={user.role === 'admin' || Boolean(updatingId)}
                    className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                      user.isActive
                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                        : 'border-green-200 text-green-700 hover:bg-green-50'
                    }`}
                  >
                    {updatingId === user._id
                      ? 'Updating...'
                      : user.role === 'admin'
                        ? 'Admin protected'
                        : user.isActive
                          ? 'Deactivate'
                          : 'Activate'}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!loading && !error && pageCount > 1 && (
            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="rounded-lg border border-border px-3 py-2 text-sm font-semibold text-heading disabled:opacity-50"
              >
                Previous
              </button>
              <p className="text-sm text-muted">Page {page} of {pageCount}</p>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                disabled={page >= pageCount}
                className="rounded-lg border border-border px-3 py-2 text-sm font-semibold text-heading disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default AdminDashboard
