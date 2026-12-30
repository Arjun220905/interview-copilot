import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { Link, useParams } from 'react-router-dom'

import { ArrowLeft, Pause, Play } from 'lucide-react'

import Navbar from '../components/shared/Navbar'

import { getInterview } from '../services/report.service'

import type {
  InterviewReplayPayload,
  ReplayAnalytics,
  StoredReportShape,
  SuggestionData,
  TranscriptMessage,
} from '../types/replay-analytics'

function formatClock(
  iso: string | null | undefined
) {
  if (!iso) return '–'

  try {
    return new Date(iso).toLocaleTimeString(
      'en-US',
      {
        hour: 'numeric',
        minute: '2-digit',
      }
    )
  } catch {
    return '–'
  }
}

function formatDurationMs(ms: number) {
  if (ms <= 0) return '–'

  const m = Math.floor(ms / 60000)

  const s = Math.floor((ms % 60000) / 1000)

  if (m <= 0) return `${s}s`

  return `${m}m ${s}s`
}

type TimelineEvent =
  | {
      kind: 'transcript'

      ts: number

      transcript: TranscriptMessage

      order: number
    }
  | {
      kind: 'suggestion'

      ts: number

      suggestion: SuggestionData

      order: number
    }

function buildTimelineEvents(
  transcripts: TranscriptMessage[],
  suggestions: SuggestionData[]
): TimelineEvent[] {
  let order = 0

  const fromT: TimelineEvent[] =
    transcripts.map((transcript) => {
      const ts = Date.parse(
        transcript.timestamp
      )

      order += 1

      return {
        kind: 'transcript',

        ts: Number.isFinite(ts)
          ? ts
          : 0,

        transcript,

        order,
      }
    })

  let sOrder =
    transcripts.length

  const fromS: TimelineEvent[] =
    suggestions.map((suggestion) => {
      const ts = Date.parse(
        suggestion.timestamp
      )

      sOrder += 1

      return {
        kind: 'suggestion',

        ts: Number.isFinite(ts)
          ? ts
          : 0,

        suggestion,

        order: sOrder,
      }
    })

  return [...fromT, ...fromS].sort(
    (a, b) =>
      a.ts - b.ts ||
      a.order - b.order
  )
}

function deriveFeedback(
  report: StoredReportShape | null | undefined,
  metrics: ReplayAnalytics,
  fillerTotal: number
) {
  const strengths: string[] = []

  const weaknesses: string[] = []

  const recommendations: string[] =
    []

  if (
    Array.isArray(
      report?.strengths
    ) &&
    report.strengths.length
  ) {
    strengths.push(
      ...report.strengths.slice(0, 8)
    )
  }

  if (
    Array.isArray(
      report?.weaknesses
    ) &&
    report.weaknesses.length
  ) {
    weaknesses.push(
      ...report.weaknesses.slice(0, 8)
    )
  }

  const improv =
    report?.improvementSuggestions

  if (
    Array.isArray(
      improv
    )
  ) {
    recommendations.push(
      ...improv.slice(0, 8)
    )
  }

  const a = metrics.averages

  const conf = a.confidence ?? 0

  const gram = a.grammar ?? 0

  const clar = a.clarity ?? 0

  if (
    !report?.strengths?.length
  ) {
    if (gram >= 70) {
      strengths.push(
        'Clear, well-formed sentences throughout'
      )
    }

    if (conf >= 70) {
      strengths.push(
        'Confidence stayed high through the session'
      )
    }

    if (gram >= 60 && clar >= 60) {
      strengths.push(
        'Answers were structured and easy to follow'
      )
    }

    if (strengths.length === 0) {
      strengths.push(
        'Replay the session to find what to work on'
      )
    }
  }

  if (
    !report?.weaknesses?.length
  ) {
    if (fillerTotal >= 18) {
      weaknesses.push(
        'Filler words broke up your answers'
      )
    }

    if (conf !== 0 && conf < 55) {
      weaknesses.push(
        'Confidence was low. Decide on two or three points before you answer'
      )
    }

    if (gram !== 0 && gram < 55) {
      weaknesses.push(
        'Shorter sentences would make answers easier to follow'
      )
    }

    if (weaknesses.length === 0) {
      weaknesses.push(
        'Check whether your follow-up answers went deep enough'
      )
    }
  }

  if (
    recommendations.length === 0
  ) {
    if (clar !== 0 && clar < 65) {
      recommendations.push(
        'Speak slower and finish thoughts before layering new ideas'
      )
    }

    if (fillerTotal >= 10) {
      recommendations.push(
        'Pause silently instead of using fillers between points'
      )
    }

    recommendations.push(
      'Use STAR: situation, task, action, measurable result'
    )

    recommendations.push(
      'Rehearse 60-second summaries for recurring behavioral prompts'
    )
  }

  return {
    strengths: strengths.slice(
      0,
      6
    ),

    weaknesses: weaknesses.slice(
      0,
      6
    ),

    recommendations: recommendations.slice(
      0,
      6
    ),
  }
}

const MEASURES = {
  confidence: { label: 'Confidence', read: (t: TranscriptMessage) => t.confidenceScore },
  grammar: { label: 'Grammar', read: (t: TranscriptMessage) => t.grammarScore },
  clarity: { label: 'Clarity', read: (t: TranscriptMessage) => t.clarityScore },
  fillers: { label: 'Fillers', read: (t: TranscriptMessage) => t.fillerCount },
} as const

type Measure = keyof typeof MEASURES

/** Below this, a score is drawn in the warning colour. */
const LOW_SCORE = 55

function sessionTitle(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Interview replay'
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

/** Highlights the filler words the analyser found, in place, in the sentence they were said in. */
function markFillers(text: string, fillers: string[] | undefined): ReactNode {
  const words = [...new Set(fillers ?? [])].filter(Boolean).sort((a, b) => b.length - a.length)
  if (!words.length) return text
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = text.split(new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi'))
  return parts.map((part, i) => i % 2
    ? <mark key={i} className="rounded-sm bg-mark px-1 text-ink">{part}</mark>
    : <Fragment key={i}>{part}</Fragment>)
}

function ScoreRow({ label, value }: { label: string; value: number | null | undefined }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 py-2.5">
      <dt className="text-sm">{label}</dt>
      <dd className="text-base font-semibold tabular-nums">{value ?? '–'}</dd>
      <div className="col-span-2 h-1 bg-wash" aria-hidden="true">
        <div
          className={`h-full ${value != null && value < LOW_SCORE ? 'bg-warn' : 'bg-accent'}`}
          style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
        />
      </div>
    </div>
  )
}

function FeedbackList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="border-t border-line pt-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

function ReplaySkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-6 px-4 py-8 sm:px-6" aria-label="Loading replay" role="status">
      <div className="h-9 max-w-sm rounded bg-wash" />
      <div className="h-44 rounded-lg bg-wash" />
      <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
        <div className="h-96 rounded-lg bg-wash" />
        <div className="h-96 rounded-lg bg-wash" />
      </div>
    </div>
  )
}

export default function ReplayPage() {
  const { id } = useParams<{ id: string }>()
  const [payload, setPayload] = useState<InterviewReplayPayload | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedStep, setSelectedStep] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [measure, setMeasure] = useState<Measure>('confidence')
  const listRef = useRef<HTMLOListElement>(null)

  const events = useMemo(() => {
    if (!payload) return []
    // The copilot can repeat the same advice for several captions in a row. Show it once.
    const suggestions = payload.suggestions.filter((item, i, all) => item.text !== all[i - 1]?.text)
    return buildTimelineEvents(payload.transcripts, suggestions)
  }, [payload])

  useEffect(() => {
    let cancelled = false

    async function run() {
      if (!id) {
        setLoadError('Missing interview id')
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const data = await getInterview(id)
        if (!cancelled) {
          setSelectedStep(null)
          setPlaying(false)
          setPayload(data)
          setLoadError(null)
        }
      } catch {
        if (!cancelled) {
          setLoadError('Interview could not be loaded.')
          setPayload(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void run()
    return () => { cancelled = true }
  }, [id])

  // A step is the number of events already played. A fresh replay opens fully played.
  const step = Math.min(selectedStep ?? events.length, events.length)

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      const next = Math.min(step + 1, events.length)
      setSelectedStep(next)
      if (next === events.length) setPlaying(false)
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [playing, step, events.length])

  // Keep the current line in view by scrolling the transcript only, never the page.
  useEffect(() => {
    const list = listRef.current
    const row = list?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!list || !row || selectedStep === null) return
    const top = row.offsetTop - list.offsetTop
    if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: Math.max(0, top - 80), behavior: 'smooth' })
    }
  }, [selectedStep])

  const feedback = useMemo(
    () => payload
      ? deriveFeedback(payload.report, payload.replayMetrics, payload.fillerAnalytics.totalFillerOccurrences)
      : { strengths: [], weaknesses: [], recommendations: [] },
    [payload]
  )

  if (loading) {
    return <div className="min-h-screen"><Navbar /><ReplaySkeleton /></div>
  }

  if (loadError || !payload) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 py-24">
          <h1 className="text-2xl font-semibold">{loadError ?? 'Something went wrong'}</h1>
          <p className="mt-3 text-muted">The link may be out of date, or this session was removed.</p>
          <Link to="/reports" className="mt-6 inline-block rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-strong">
            Back to sessions
          </Link>
        </main>
      </div>
    )
  }

  function seek(next: number) {
    setPlaying(false)
    setSelectedStep(next)
  }

  function togglePlay() {
    if (!playing && step >= events.length) setSelectedStep(0)
    setPlaying(!playing)
  }

  const averages = payload.replayMetrics.averages
  const spoken = events.flatMap((event, index) => event.kind === 'transcript' ? [{ transcript: event.transcript, step: index + 1 }] : [])
  const read = MEASURES[measure].read
  const top = measure === 'fillers' ? Math.max(1, ...spoken.map((s) => s.transcript.fillerCount ?? 0)) : 100
  const current = events[step - 1]
  const currentSpoken = spoken.filter((s) => s.step <= step).at(-1)
  const fillerWords = payload.fillerAnalytics.breakdown.slice(0, 8)
  const dash = '–'

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
        <Link to="/reports" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All sessions
        </Link>

        <header className="mt-3 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">{sessionTitle(payload.createdAt)}</h1>
          <p className="text-sm text-muted">
            {formatClock(payload.createdAt)}
            {', '}{payload.transcripts.length} captions
            {', '}{formatDurationMs(payload.replayMetrics.durationEstimateMs)} long
          </p>
        </header>

        {spoken.length > 0 && (
          <section aria-label="Session timeline" className="mt-6 rounded-lg bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause replay' : 'Play replay'}
                  className="grid h-10 w-10 place-items-center rounded-full bg-accent text-white hover:bg-accent-strong"
                >
                  {playing
                    ? <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    : <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />}
                </button>
                <p className="text-sm text-muted">
                  <span className="font-semibold text-ink">{currentSpoken ? formatClock(currentSpoken.transcript.timestamp) : 'Start'}</span>
                  {currentSpoken ? ` ${currentSpoken.transcript.speaker}` : ''}
                </p>
              </div>
              <div role="group" aria-label="Measure shown" className="flex flex-wrap rounded-md bg-wash p-1">
                {(Object.keys(MEASURES) as Measure[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={measure === key}
                    onClick={() => setMeasure(key)}
                    className={`rounded px-3 py-1.5 text-sm ${measure === key ? 'bg-surface font-semibold text-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {MEASURES[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex h-36 items-stretch gap-1.5 sm:gap-3">
              {spoken.map(({ transcript, step: at }) => {
                const value = read(transcript)
                const played = at <= step
                const isCurrent = at === currentSpoken?.step
                const low = measure === 'fillers' ? (value ?? 0) > 0 : value != null && value < LOW_SCORE
                const fill = low
                  ? played ? 'bg-[#e5a51b]' : 'bg-warn-soft'
                  : played ? 'bg-accent' : 'bg-accent-soft'
                return (
                  <button
                    key={at}
                    type="button"
                    onClick={() => seek(at)}
                    aria-label={`${formatClock(transcript.timestamp)}, ${transcript.speaker}, ${MEASURES[measure].label.toLowerCase()} ${value ?? 'not scored'}`}
                    className="group flex min-w-0 flex-1 flex-col gap-1.5"
                  >
                    <span className="flex min-h-0 flex-1 flex-col justify-end gap-1">
                      <span className={`text-center text-xs tabular-nums ${isCurrent ? 'font-semibold text-ink' : 'text-muted'}`}>{value ?? dash}</span>
                      <span
                        className={`block w-full rounded-t-sm transition-[height,background-color] duration-300 group-hover:brightness-90 ${fill}`}
                        style={{ height: `${Math.max(2, ((value ?? 0) / top) * 82)}%` }}
                      />
                    </span>
                    <span className={`h-0.5 w-full ${isCurrent ? 'bg-ink' : 'bg-line'}`} />
                  </button>
                )
              })}
            </div>
          </section>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <section aria-labelledby="transcript-title" className="rounded-lg bg-surface">
            <h2 id="transcript-title" className="px-4 pb-1 pt-5 text-lg font-semibold sm:px-6">Transcript</h2>
            {events.length === 0 && (
              <p className="px-4 pb-10 pt-3 text-muted sm:px-6">No finished captions were saved for this session.</p>
            )}
            <ol ref={listRef} className="max-h-[44rem] overflow-y-auto pb-3">
              {events.map((event, index) => {
                const at = index + 1
                const ahead = at > step
                if (event.kind === 'suggestion') {
                  return (
                    <li key={at} aria-current={event === current ? 'step' : undefined} className="px-4 py-2 sm:px-6">
                      <div className={`rounded-md bg-accent-soft px-4 py-3 text-sm leading-relaxed sm:ml-28 ${ahead ? 'text-muted' : ''}`}>
                        <span className="font-semibold text-accent-strong">Suggested </span>
                        {event.suggestion.text}
                      </div>
                    </li>
                  )
                }
                const t = event.transcript
                const isCurrent = event === current
                const weak = t.confidenceScore != null && t.confidenceScore < LOW_SCORE
                return (
                  <li
                    key={at}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:px-6 ${isCurrent ? 'bg-wash' : ''}`}
                  >
                    <button type="button" onClick={() => seek(at)} className="flex gap-2 self-start text-left text-sm sm:block" aria-label={`Go to ${formatClock(t.timestamp)}`}>
                      <span className="block truncate font-semibold">{t.speaker}</span>
                      <span className="block text-muted">{formatClock(t.timestamp)}</span>
                    </button>
                    <p className={`leading-relaxed ${ahead ? 'text-muted' : ''}`}>{markFillers(t.text, t.fillerWords)}</p>
                    {t.confidenceScore != null && (
                      <p className={`text-sm tabular-nums ${weak ? 'font-semibold text-warn' : 'text-muted'}`} title="Confidence">
                        <span className="sm:sr-only">Confidence </span>{t.confidenceScore}
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>

          <aside className="space-y-7 lg:sticky lg:top-20">
            <div>
              <h2 className="text-lg font-semibold">Scores</h2>
              <dl className="mt-1">
                <ScoreRow label="Confidence" value={averages.confidence} />
                <ScoreRow label="Grammar" value={averages.grammar} />
                <ScoreRow label="Speaking clarity" value={averages.speakingClarity} />
                <ScoreRow label="Communication" value={averages.communication} />
                <ScoreRow label="Technical depth" value={averages.technicalDepth} />
              </dl>
            </div>
            <div className="border-t border-line pt-5">
              <h2 className="flex justify-between text-lg font-semibold">
                Filler words <span className="tabular-nums">{payload.fillerAnalytics.captionFillerSum}</span>
              </h2>
              {fillerWords.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                  {fillerWords.map((item) => (
                    <li key={item.word}>
                      <span className="rounded-sm bg-mark px-1.5 py-0.5">{item.word}</span>
                      <span className="ml-1.5 tabular-nums text-muted">{item.count}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-muted">None found in this session.</p>}
            </div>
          </aside>
        </div>

        <section aria-label="Feedback" className="mt-12 grid gap-8 md:grid-cols-3">
          <FeedbackList title="What went well" items={feedback.strengths} />
          <FeedbackList title="What to work on" items={feedback.weaknesses} />
          <FeedbackList title="Try next time" items={feedback.recommendations} />
        </section>
        {payload.report?.hiringRecommendation && (
          <p className="mt-8 text-sm text-muted">
            Report recommendation: <strong className="text-ink">{payload.report.hiringRecommendation}</strong>
          </p>
        )}
      </main>
    </div>
  )
}
