import { apiFetch } from '../services/auth.service'
import { useState } from 'react'

import { useNavigate } from 'react-router-dom'

import Navbar from '../components/shared/Navbar'
import { validateGoogleMeetUrl } from '../utils/validation'

export default function LandingPage() {
  const navigate = useNavigate()

  const [meetingUrl, setMeetingUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function startInterview() {
    try {
      setError(null)

      const token = localStorage.getItem('token')

      /*
      ====================================
      REDIRECT IF NOT LOGGED IN
      ====================================
      */

      if (!token) {
        navigate('/register')
        return
      }

      /*
      ====================================
      VALIDATE GOOGLE MEET URL
      ====================================
      */

      if (!meetingUrl.trim()) {
        setError('Please enter a Google Meet URL')
        return
      }

      if (!validateGoogleMeetUrl(meetingUrl.trim())) {
        setError('Invalid Google Meet URL. Please use format: https://meet.google.com/xxx-xxxx-xxx')
        return
      }

      /*
      ====================================
      START MEETSTREAM SESSION
      ====================================
      */

      setLoading(true)

      const response = await apiFetch(
        'start-session',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            meetingUrl: meetingUrl.trim(),
          }),
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to start session')
      }

      /*
      ====================================
      GO TO SESSION PAGE
      ====================================
      */

      navigate('/session')
    } catch (error) {
      console.error(error)
      setError(error instanceof Error && error.message || 'Failed to start interview session. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Interview practice that shows you what you said
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Paste a Google Meet link. Interview Copilot captions the call, marks filler words, and scores each answer so you can replay it.
          </p>
          <form className="mt-8 max-w-md" onSubmit={(event) => { event.preventDefault(); void startInterview() }}>
            <label htmlFor="meeting-url" className="text-sm font-semibold">Google Meet link</label>
            <input
              id="meeting-url"
              type="text"
              inputMode="url"
              placeholder="https://meet.google.com/abc-defg-hij"
              value={meetingUrl}
              onChange={(event) => { setMeetingUrl(event.target.value); setError(null) }}
              disabled={loading}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'meeting-error' : undefined}
              className="mt-2 w-full rounded-md border border-line bg-surface px-3.5 py-3 placeholder:text-muted disabled:opacity-60"
            />
            {error && <p id="meeting-error" role="alert" className="mt-2 text-sm text-bad">{error}</p>}
            <button type="submit" disabled={loading} className="mt-4 rounded-md bg-accent px-5 py-3 font-semibold text-white hover:bg-accent-strong disabled:opacity-60">
              {loading ? 'Joining the call' : 'Start interview'}
            </button>
          </form>
        </div>
        <figure className="rounded-lg bg-surface p-5 sm:p-7" aria-label="Example of a marked-up answer">
          <p className="text-sm text-muted">Interviewer</p>
          <p className="mt-1 leading-relaxed">What happens if Redis goes down?</p>
          <p className="mt-6 text-sm text-muted">You</p>
          <p className="mt-1 text-xl leading-relaxed">
            <mark className="rounded-sm bg-mark px-1">Um</mark>, I guess, <mark className="rounded-sm bg-mark px-1">like</mark>, maybe we could just, <mark className="rounded-sm bg-mark px-1 whitespace-nowrap">you know</mark>, let the requests through.
          </p>
          <p className="mt-6 rounded-md bg-accent-soft px-4 py-3 text-sm leading-relaxed">
            <span className="font-semibold text-accent-strong">Suggested </span>
            Name the fallback first, then say what it protects.
          </p>
        </figure>
      </main>
    </div>
  )
}
