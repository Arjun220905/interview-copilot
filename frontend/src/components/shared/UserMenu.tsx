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
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 transition-colors border border-white/10"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
          <User className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-medium hidden sm:block">{user.name}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl bg-neutral-900 border border-white/10 shadow-xl overflow-hidden z-50">
          <div className="p-4 border-b border-white/10">
            <p className="text-sm font-semibold text-white">{user.name}</p>
            <p className="text-xs text-white/60 mt-1">{user.email}</p>
          </div>

          <div className="py-2">
            <button onClick={() => nav('/dashboard')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-white/80 hover:bg-white/5 transition-colors">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </button>
            <button onClick={() => nav('/reports')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-white/80 hover:bg-white/5 transition-colors">
              <FileText className="w-4 h-4" /> Reports & Replay
            </button>
            <button onClick={() => nav('/analytics')} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-white/80 hover:bg-white/5 transition-colors">
              <BarChart3 className="w-4 h-4" /> AI Coach
            </button>
          </div>

          <div className="border-t border-white/10 py-2">
            <button
              onClick={() => { logout(); setIsOpen(false) }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
