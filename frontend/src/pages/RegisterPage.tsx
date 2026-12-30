import { isAxiosError } from 'axios'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registerUser } from '../services/auth.service'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!name || !email || !password) {
      setError('Please fill in all fields')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    try {
      setLoading(true)
      await registerUser({ name, email, password })
      navigate('/login')
    } catch (error) {
      console.error(error)
      setError(isAxiosError<{ message?: string }>(error) && error.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper text-ink p-4">
      <form
        onSubmit={handleRegister}
        className="w-full max-w-md rounded-lg border border-line bg-surface p-8"
      >
        <h1 className="mb-2 text-3xl font-bold">Create Account</h1>
        <p className="mb-6 text-sm text-muted">Sign up to get started</p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-bad-soft border border-bad text-bad text-sm">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-ink">Name</label>
          <input
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-line bg-paper px-4 py-3 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-ink">Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-line bg-paper px-4 py-3 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2 text-ink">Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-line bg-paper px-4 py-3 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
          />
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-accent text-white py-3 font-semibold hover:bg-accent-strong transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </button>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-accent hover:text-accent font-medium">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}