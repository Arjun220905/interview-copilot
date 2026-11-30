import { apiFetch } from '../services/auth.service'
import {
  BarChart3,
  BrainCircuit,
  ClipboardCheck,
  FileText,
  PlayCircle,
  Sparkles,
} from 'lucide-react'

import { useState } from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import { validateGoogleMeetUrl } from '../utils/validation'

const features = [
  {
    title: 'Real-Time Transcript',
    description:
      'Capture every question and response live so candidates and interviewers never miss critical details.',
    icon: FileText,
  },

  {
    title: 'AI Copilot Suggestions',
    description:
      'Get contextual prompts and answer guidance in real time to stay concise, structured, and confident.',
    icon: BrainCircuit,
  },

  {
    title: 'Interview Analytics',
    description:
      'Track speaking pace, clarity, sentiment, and coverage to continuously improve interview performance.',
    icon: BarChart3,
  },

  {
    title: 'Hiring Scorecards',
    description:
      'Standardize evaluations with role-aligned scorecards and instant summaries for faster decisions.',
    icon: ClipboardCheck,
  },
]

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
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-8rem] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[110px]" />

          <div className="absolute bottom-[-10rem] right-[-6rem] h-[24rem] w-[24rem] rounded-full bg-cyan-500/15 blur-[100px]" />

          <div className="absolute left-[-8rem] top-[18rem] h-[20rem] w-[20rem] rounded-full bg-fuchsia-500/10 blur-[100px]" />
        </div>

        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 lg:px-8">
          <div className="inline-flex items-center gap-2 text-sm font-medium tracking-wide text-neutral-200">
            <Sparkles className="h-4 w-4 text-indigo-400" />

            Interview Copilot AI
          </div>

          <Link
            to="/login"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-neutral-100 transition hover:bg-white/10"
          >
            Sign In
          </Link>
        </header>

        <main className="mx-auto max-w-6xl px-6 pb-20 pt-10 lg:px-8 lg:pb-28 lg:pt-20">
          <section className="mx-auto max-w-4xl text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-[0.18em] text-neutral-300">
              Real-time AI interview support
            </p>

            <h1 className="bg-gradient-to-b from-white via-white to-neutral-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl lg:text-6xl">
              Ace every interview with
              Interview Copilot AI
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
              Interview Copilot AI provides
              real-time guidance, live
              transcription, and actionable
              insights to help you answer
              better, communicate clearly,
              and stand out in every
              technical or behavioral
              interview.
            </p>

            <div className="mt-10 flex w-full flex-col items-center gap-4">
              <div className="w-full max-w-xl">
                <input
                  type="text"
                  placeholder="Paste Google Meet URL (e.g., https://meet.google.com/abc-defg-hij)"
                  value={meetingUrl}
                  onChange={(e) => {
                    setMeetingUrl(e.target.value)
                    setError(null)
                  }}
                  disabled={loading}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {error && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                    <svg className="h-5 w-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="flex w-full max-w-xl flex-col items-center justify-center gap-4 sm:flex-row">
                <button
                  onClick={startInterview}
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3 text-sm font-medium text-white shadow-lg shadow-indigo-500/30 transition hover:from-indigo-400 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed sm:w-auto"
                >
                  {loading ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Joining Meeting...
                    </>
                  ) : (
                    'Start Interview'
                  )}
                </button>

                <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-medium text-neutral-100 transition hover:bg-white/10 sm:w-auto">
                  <PlayCircle className="h-4 w-4" />
                  View Demo
                </button>
              </div>
            </div>
          </section>

          <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:mt-20 lg:gap-6">
            {features.map((feature) => {
              const Icon = feature.icon

              return (
                <article
                  key={feature.title}
                  className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05]"
                >
                  <div className="mb-4 inline-flex rounded-xl border border-white/10 bg-white/5 p-3 text-indigo-300">
                    <Icon className="h-5 w-5" />
                  </div>

                  <h3 className="text-lg font-semibold text-white">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                    {feature.description}
                  </p>
                </article>
              )
            })}
          </section>
        </main>
      </div>
    </div>
  )
}