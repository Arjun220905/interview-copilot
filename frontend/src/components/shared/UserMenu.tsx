import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, LogOut, BarChart3, FileText, ChevronDown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!user) return null

  const nav = (path: string) => { navigate(path); setIsOpen(false) }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-11 items-center gap-2 rounded-md px-2 text-muted hover:text-ink"
      >
        <User className="h-4 w-4 sm:hidden" aria-label="Account" />
        <span className="text-sm hidden sm:block">{user.name}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-lg bg-surface border border-line overflow-hidden z-50">
          <div className="p-4 border-b border-line">
            <p className="text-sm font-semibold text-ink">{user.name}</p>
            <p className="text-xs text-muted mt-1">{user.email}</p>
          </div>

          <div className="py-2">
            <button onClick={() => nav('/dashboard')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-ink hover:bg-wash transition-colors">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </button>
            <button onClick={() => nav('/reports')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-ink hover:bg-wash transition-colors">
              <FileText className="w-4 h-4" /> Sessions
            </button>
            <button onClick={() => nav('/analytics')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-ink hover:bg-wash transition-colors">
              <BarChart3 className="w-4 h-4" /> Progress
            </button>
          </div>

          <div className="border-t border-line py-2">
            <button
              onClick={() => { logout(); setIsOpen(false) }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-bad hover:bg-bad-soft transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
