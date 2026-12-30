import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/shared/Navbar'
import { getInterviews, type Interview } from '../services/report.service'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDuration(
  transcripts?: Interview['transcripts']
) {
  if (
    !transcripts ||
    transcripts.length < 2
  ) {
    return '–'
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

const COLUMNS = ['Length', 'Captions', 'Confidence', 'Grammar', 'Fillers']

export default function ReportsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getInterviews()
      .then((data) => { if (!cancelled) setInterviews(data) })
      .catch(() => { if (!cancelled) setError('Could not load your sessions. Check your connection and try again.') })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Sessions</h1>
          <Link to="/session" className="rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-strong">
            Open live session
          </Link>
        </div>

        {error && <p role="alert" className="mt-6 rounded-md bg-bad-soft px-4 py-3 text-bad">{error}</p>}
        {loading && (
          <div role="status" aria-label="Loading sessions" className="mt-6 space-y-2">
            {[0, 1, 2].map((row) => <div key={row} className="h-20 animate-pulse rounded-lg bg-wash" />)}
          </div>
        )}
        {!loading && !error && interviews.length === 0 && (
          <p className="mt-6 max-w-md text-muted">No sessions yet. After your first interview, its transcript and scores are saved here to replay.</p>
        )}

        {interviews.length > 0 && (
          <ul className="mt-6 divide-y divide-line rounded-lg bg-surface">
            {interviews.map((interview) => {
              const confidence = interview.confidenceSummary
              const values = [
                formatDuration(interview.transcripts),
                interview.transcripts?.length ?? 0,
                confidence?.averageConfidence ?? avgScore(interview.transcripts, 'confidenceScore') ?? '–',
                avgScore(interview.transcripts, 'grammarScore') ?? '–',
                totalFillers(interview.transcripts),
              ]
              return (
                <li key={interview._id}>
                  <Link to={`/replay/${interview._id}`} className="grid gap-x-6 gap-y-3 px-5 py-4 hover:bg-wash md:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)] md:items-center">
                    <span>
                      <span className="block font-semibold">{formatDate(interview.createdAt)}</span>
                      <span className="block text-sm text-muted">
                        {confidence ? `Confidence from ${confidence.lowestConfidence} to ${confidence.peakConfidence}` : interview.status ?? 'Not scored'}
                      </span>
                    </span>
                    <span className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                      {COLUMNS.map((label, i) => (
                        <span key={label}>
                          <span className="block text-lg font-semibold">{values[i]}</span>
                          <span className="block text-sm text-muted">{label}</span>
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        {interviews.length > 0 && (
          <Link to="/report" className="mt-6 inline-block text-sm text-accent underline underline-offset-4 hover:text-accent-strong">Open written reports</Link>
        )}
      </main>
    </div>
  )
}
