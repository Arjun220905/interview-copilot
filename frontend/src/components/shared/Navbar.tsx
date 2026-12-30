import { Link, NavLink } from 'react-router-dom'
import UserMenu from './UserMenu'
import { useAuth } from '../../context/AuthContext'

const LINKS = [
  { to: '/session', label: 'Live' },
  { to: '/reports', label: 'Sessions' },
  { to: '/analytics', label: 'Progress' },
]

export default function Navbar() {
  const { isAuthenticated } = useAuth()

  return (
    <nav aria-label="Main" className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="py-3 font-semibold tracking-tight">
          Interview Copilot
        </Link>
        {isAuthenticated ? (
          <>
            <div className="order-last flex w-full gap-5 text-sm sm:order-none sm:mr-auto sm:w-auto">
              {LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `py-3 ${isActive ? 'font-semibold text-ink' : 'text-muted hover:text-ink'}`}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
            <UserMenu />
          </>
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <Link to="/login" className="px-3 py-2 text-muted hover:text-ink">Sign in</Link>
            <Link to="/register" className="rounded-md bg-accent px-3.5 py-2 font-semibold text-white hover:bg-accent-strong">Create account</Link>
          </div>
        )}
      </div>
    </nav>
  )
}
