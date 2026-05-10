import {
  useEffect,
  useState,
} from 'react'

import {
  useNavigate,
} from 'react-router-dom'

import {
  BarChart3,
  Calendar,
  FileText,
  MessageSquare,
  Mic,
  Play,
} from 'lucide-react'

import Navbar from '../components/shared/Navbar'

import {
  getInterviews,
} from '../services/report.service'

import type { Interview } from '../services/report.service'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(
    'en-US',
    {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }
  )
}

function formatDuration(
  transcripts?: Interview['transcripts']
) {
  if (
    !transcripts ||
    transcripts.length < 2
  ) {
    return '—'
  }

  const first = new Date(
    transcripts[0].timestamp
  ).getTime()

  const last = new Date(
    transcripts[transcripts.length - 1]
      .timestamp
  ).getTime()

  const mins = Math.round(
    (last - first) / 60000
  )

  return mins > 0 ? `${mins} min` : '< 1 min'
}

function totalFillers(
  transcripts?: Interview['transcripts']
) {
  if (!transcripts?.length) return 0

  return transcripts.reduce(
    (sum, t) => sum + (t.fillerCount ?? 0),

    0
  )
}

function avgScore(
  transcripts: Interview['transcripts'],
  key:
    | 'grammarScore'
    | 'confidenceScore'
) {
  if (!transcripts?.length) return null

  const vals = transcripts
    .map((t) => t[key])
    .filter(
      (v): v is number =>
        v !== null && v !== undefined
    )

  if (!vals.length) return null

  return Math.round(
    vals.reduce((a, b) => a + b, 0) /
      vals.length
  )
}

function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-white/10 bg-neutral-900/80 p-6 animate-pulse space-y-4">
      <div className="h-5 w-1/3 rounded bg-neutral-800" />

      <div className="h-3 w-1/2 rounded bg-neutral-800" />

      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="h-14 rounded-xl bg-neutral-800" />

        <div className="h-14 rounded-xl bg-neutral-800" />

        <div className="h-14 rounded-xl bg-neutral-800" />

        <div className="h-14 rounded-xl bg-neutral-800" />
      </div>

      <div className="h-11 rounded-xl bg-neutral-800" />
    </div>
  )
}

export default function ReportsPage() {
  const navigate = useNavigate()

  const [interviews, setInterviews] =
    useState<Interview[]>([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] = useState<
    string | null
  >(null)

  const [
    analyticsOpenFor,
    setAnalyticsOpenFor,
  ] =
    useState<string | null>(
      null
    )

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)

        const data = await getInterviews()

        if (!cancelled) {
          setInterviews(data)

          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError(
            'Could not load interviews. Check your connection and try again.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <header className="border-b border-white/10 bg-gradient-to-r from-neutral-950 via-neutral-900/90 to-neutral-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em] text-white/50">
              <BarChart3 className="h-3.5 w-3.5" />

              Replay library
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Interview replays & analytics
            </h1>

            <p className="mt-2 max-w-xl text-sm text-neutral-400">
              Open any session for a chronological replay with AI
              suggestions, charts, and feedback — without touching
              your live MeetStream workflow.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/session')}
            className="rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-medium shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400"
          >
            + Live session
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-8 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[
              'a',
              'b',
              'c',
            ].map((k) => (
              <CardSkeleton key={k} />
            ))}
          </div>
        )}

        {!loading &&
          interviews.length === 0 &&
          !error && (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-neutral-950/50 py-24 text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/[0.04]">
                <Mic className="h-10 w-10 text-white/25" />
              </div>

              <h2 className="text-xl font-semibold">
                No interviews yet
              </h2>

              <p className="mt-2 max-w-md text-sm text-neutral-400">
                Run a Google Meet session with the copilot —
                transcripts and analytics will appear here for full
                replay.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate('/session')
                }
                className="mt-8 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3 text-sm font-medium transition hover:opacity-95"
              >
                Start interview
              </button>
            </div>
          )}

        {!loading &&
          interviews.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {interviews.map((iv, idx) => {
                const confAvg =
                  iv.confidenceSummary
                    ?.averageConfidence ??
                  avgScore(
                    iv.transcripts,
                    'confidenceScore'
                  )

                const grammarAvg =
                  avgScore(
                    iv.transcripts,
                    'grammarScore'
                  )

                const tCount =
                  iv.transcripts?.length ?? 0

                const sCount =
                  iv.suggestions?.length ?? 0

                const fillersTotal =
                  totalFillers(iv.transcripts)

                const dur =
                  formatDuration(
                    iv.transcripts
                  )

                const meetingLabel =
                  iv.meetingId &&
                  iv.meetingId.length > 0
                    ? iv.meetingId
                    : '(no bot id yet)'

                const analyticsOpen =
                  analyticsOpenFor === iv._id

                const cs =
                  iv.confidenceSummary

                return (
                  <article
                    key={iv._id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/60 p-6 shadow-xl shadow-black/40 transition hover:-translate-y-0.5 hover:border-white/20"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-cyan-500/5 opacity-0 transition group-hover:opacity-100" />

                    <div className="relative">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-semibold text-white">
                            Session #{idx + 1}
                          </h2>

                          <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />

                            <span>
                              Session date:{' '}
                              {formatDate(iv.createdAt)}
                            </span>
                          </div>
                        </div>

                        {iv.resumeMetadata && (
                          <span className="shrink-0 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                            Resume-aware
                          </span>
                        )}
                      </div>

                      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5 transition group-hover:bg-black/35 md:col-span-3">
                          <dt className="text-[11px] uppercase tracking-wide text-neutral-500">
                            Meeting ID
                          </dt>

                          <dd className="mt-0.5 truncate font-mono text-xs text-neutral-200">
                            {meetingLabel}
                          </dd>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                          <dt className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-neutral-500">
                            <FileText className="h-3 w-3" />

                            Transcript count
                          </dt>

                          <dd className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                            {tCount}
                          </dd>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                          <dt className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-neutral-500">
                            <MessageSquare className="h-3 w-3" />

                            Suggestions count
                          </dt>

                          <dd className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                            {sCount}
                          </dd>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                          <dt className="text-[11px] uppercase tracking-wide text-neutral-500">
                            Confidence score
                          </dt>

                          <dd className="mt-0.5 text-lg font-semibold tabular-nums text-cyan-400">
                            {confAvg ??
                              '—'}
                          </dd>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                          <dt className="text-[11px] uppercase tracking-wide text-neutral-500">
                            Grammar score
                          </dt>

                          <dd className="mt-0.5 text-lg font-semibold tabular-nums text-indigo-400">
                            {grammarAvg ??
                              '—'}
                          </dd>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                          <dt className="text-[11px] uppercase tracking-wide text-neutral-500">
                            Filler words
                          </dt>

                          <dd className="mt-0.5 text-lg font-semibold tabular-nums text-amber-300">
                            {fillersTotal}
                          </dd>
                        </div>
                      </dl>

                      {analyticsOpen && (
                        <div
                          className="relative mt-4 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] px-4 py-4 text-sm"
                          id={`session-analytics-${iv._id}`}
                        >
                          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                            <BarChart3 className="h-3.5 w-3.5" />

                            Session analytics
                          </h3>

                          <div className="mt-3 space-y-2 text-xs text-neutral-300">
                            <p>
                              <span className="text-neutral-500">
                                Est. duration:{' '}
                              </span>

                              <span className="font-medium text-white">
                                {dur}
                              </span>
                            </p>

                            {cs ? (
                              <ul className="space-y-1.5 text-neutral-400">
                                <li>
                                  <span className="text-neutral-500">
                                    Confidence — peak:
                                  </span>{' '}
                                  {
                                    cs.peakConfidence
                                  }
                                  {' · '}
                                  lowest:{' '}
                                  {
                                    cs.lowestConfidence
                                  }
                                  {' · '}
                                  avg:{' '}
                                  {
                                    cs.averageConfidence
                                  }
                                </li>

                                {cs.dominantTone ? (
                                  <li>
                                    <span className="text-neutral-500">
                                      Dominant tone:
                                    </span>{' '}

                                    {
                                      cs.dominantTone
                                    }
                                  </li>
                                ) : null}

                                {iv.status ? (
                                  <li>
                                    <span className="text-neutral-500">
                                      Status:
                                    </span>{' '}

                                    {iv.status}
                                  </li>
                                ) : null}
                              </ul>
                            ) : (
                              <p className="text-neutral-500">
                                No aggregated confidence telemetry for this session.
                                Replay the session for full charts and timelines.
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="relative mt-6 flex flex-col gap-3 sm:flex-row">
                        <button
                          type="button"
                          aria-expanded={analyticsOpen}
                          aria-controls={`session-analytics-${iv._id}`}
                          onClick={() => {
                            const willOpen =
                              analyticsOpenFor !==
                              iv._id

                            setAnalyticsOpenFor(
                              willOpen ? iv._id : null
                            )

                            if (willOpen) {
                              window.setTimeout(
                                () => {
                                  document
                                    .getElementById(
                                      `session-analytics-${iv._id}`
                                    )
                                    ?.scrollIntoView(
                                      {
                                        behavior:
                                          'smooth',

                                        block:
                                          'nearest',
                                      }
                                    )
                                },

                                100
                              )
                            }
                          }}
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${analyticsOpen ? 'border border-indigo-400/50 bg-indigo-500/20 text-white' : 'border border-white/15 bg-white/5 text-white hover:border-white/25 hover:bg-white/10'}`}
                        >
                          <BarChart3 className="h-4 w-4 shrink-0" />

                          View Analytics
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/replay/${iv._id}`
                            )
                          }
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-indigo-900/40 transition hover:from-indigo-500 hover:to-purple-500"
                        >
                          <Play className="h-4 w-4 shrink-0" />

                          Replay Session
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

        {!loading &&
          interviews.length > 0 && (
            <p className="mt-10 text-center text-xs text-neutral-600">
              Need the AI-written PDF-style report?
              Visit{' '}
              <button
                type="button"
                onClick={() =>
                  navigate('/report')
                }
                className="text-indigo-400 underline underline-offset-2 hover:text-indigo-300"
              >
                Legacy report view
              </button>
              .
            </p>
          )}
      </main>
    </div>
  )
}
