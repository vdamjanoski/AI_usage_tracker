import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

// Sends logged-out users to /login. With managerOnly, employees are sent
// back to their own list. (The database enforces the same rules via RLS.)
export default function ProtectedRoute({ managerOnly = false, children }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="muted center">Loading…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (managerOnly && !isManager) return <Navigate to="/my-use-cases" replace />
  return children
}
