import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { GITHUB_URL } from '../constants'

export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <NavLink to="/" className="brand">AI Usage Tracker</NavLink>
          {user && (
            <nav className="nav">
              <NavLink to="/my-use-cases">My use cases</NavLink>
              {isManager && <NavLink to="/review">Review</NavLink>}
              {isManager && <NavLink to="/dashboard">Dashboard</NavLink>}
            </nav>
          )}
          {user && (
            <div className="user">
              <span className="user-name">{profile?.full_name || user.email}</span>
              <span className={`role role-${profile?.role ?? 'employee'}`}>{profile?.role ?? 'employee'}</span>
              <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
            </div>
          )}
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <footer className="footer">
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">View the project on GitHub</a>
      </footer>
    </div>
  )
}
