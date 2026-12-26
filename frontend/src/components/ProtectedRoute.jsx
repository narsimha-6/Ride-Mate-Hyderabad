import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { API_BASE_URL } from '../api'

function ProtectedRoute() {
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function checkSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          credentials: 'include',
          signal: controller.signal,
        })

        if (response.status === 401) {
          setStatus('unauthenticated')
          return
        }

        if (!response.ok) {
          setStatus('error')
          return
        }

        setStatus('authenticated')
      } catch (error) {
        if (error.name !== 'AbortError') {
          setStatus('error')
        }
      }
    }

    checkSession()

    return () => controller.abort()
  }, [])

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-heading">
        Checking your session...
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
        <p className="font-semibold text-heading">
          Unable to check your session.
        </p>

        <p className="text-sm text-muted">
          Please check that the backend is running and refresh the page.
        </p>
      </div>
    )
  }

  return <Outlet />
}

export default ProtectedRoute