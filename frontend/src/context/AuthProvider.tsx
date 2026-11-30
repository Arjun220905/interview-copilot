import { socket } from '../services/socket'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext, type User } from './AuthContext'
import { isTokenExpired } from '../services/auth.service'

function readSession(): { token: string; user: User } | null {
  const token = localStorage.getItem('token')
  const rawUser = localStorage.getItem('user')
  if (!token || !rawUser || isTokenExpired(token)) return null

  try {
    return { token, user: JSON.parse(rawUser) }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSession)
  const navigate = useNavigate()
  const token = session?.token ?? null

  useEffect(() => {
    if (!session) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
  }, [session])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setSession(null)
    navigate('/login')
  }, [navigate])

  useEffect(() => {
    if (!token) return
    const onConnectionError = (error: Error) => {
      if (error.message === 'Authentication required') logout()
    }
    socket.on('connect_error', onConnectionError)
    socket.connect()
    const timer = window.setInterval(() => {
      if (isTokenExpired(token)) logout()
    }, 60_000)
    return () => {
      window.clearInterval(timer)
      socket.off('connect_error', onConnectionError)
      socket.disconnect()
    }
  }, [token, logout])

  function login(token: string, user: User) {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setSession({ token, user })
  }

  function updateUser(user: User) {
    localStorage.setItem('user', JSON.stringify(user))
    setSession(current => current && { ...current, user })
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null, token, isAuthenticated: !!token && !!session?.user,
      isLoading: false, login, logout, updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
