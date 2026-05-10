import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  Link,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  Gauge,
  MessageSquareQuote,
  Mic2,
  Pause,
  Play,
  ScrollText,
  Sparkles,
} from 'lucide-react'

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts'

import Navbar from '../components/shared/Navbar'

import { getInterview } from '../services/report.service'

import type {
  FillerTrendPoint,
  InterviewReplayPayload,
  ReplayAnalytics,
  SuggestionData,
  TranscriptMessage,
  StoredReportShape,
} from '../types/replay-analytics'

function formatClock(
  iso: string | null | undefined
) {
  if (!iso) return '—'

  try {
    return new Date(iso).toLocaleTimeString(
      'en-US',
      {
        hour: 'numeric',
        minute: '2-digit',
      }
    )
  } catch {
    return '—'
  }
}

function formatDurationMs(ms: number) {
  if (ms <= 0) return '—'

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

function chartRowsFromMetrics(
  rows: Array<{
    index: number

    score: number | null
  }>,
  label: string
) {
  return rows.map((r) => ({
    tick: `${label}${r.index + 1}`,

    score:
      r.score === null ||
      r.score === undefined
        ? null
        : r.score,
  }))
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
        'Technical clarity reads strong from grammar scoring'
      )
    }

    if (conf >= 70) {
      strengths.push(
        'Confidence metrics stayed elevated across the session'
      )
    }

    if (gram >= 60 && clar >= 60) {
      strengths.push(
        'Answers combined structure with understandable phrasing'
      )
    }

    if (strengths.length === 0) {
      strengths.push(
        'Session captured — replay to spot improvement opportunities'
      )
    }
  }

  if (
    !report?.weaknesses?.length
  ) {
    if (fillerTotal >= 18) {
      weaknesses.push(
        'Frequent filler words disrupted pacing'
      )
    }

    if (conf !== 0 && conf < 55) {
      weaknesses.push(
        'Confidence dips — consider grounding answers with bullets'
      )
    }

    if (gram !== 0 && gram < 55) {
      weaknesses.push(
        'Grammar score suggests sharper sentence structure helps'
      )
    }

    if (weaknesses.length === 0) {
      weaknesses.push(
        'Review transcript for depth on follow-ups'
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

const chartMargins = {
  top: 8,

  right: 8,

  left: -18,

  bottom: 4,
}

const tooltipSx = {
  backgroundColor: '#171717',

  border:
    '1px solid rgba(255,255,255,0.12)',

  borderRadius: '10px',

  color: '#fff',

  fontSize: '12px',
}

function SummaryCard({
  label,
  value,
  subtitle,
}: {
  label: string

  value: string | number

  subtitle?: string
}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-neutral-900/90 to-neutral-950 p-5 shadow-lg shadow-black/30 transition hover:border-white/20 hover:shadow-indigo-500/10"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-cyan-500/5 opacity-0 transition group-hover:opacity-100" />

      <p className="relative text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-500">
        {label}
      </p>

      <p className="relative mt-2 text-3xl font-bold tabular-nums tracking-tight text-white">
        {value}
      </p>

      {subtitle && (
        <p className="relative mt-1 text-xs text-neutral-500">
          {subtitle}
        </p>
      )}
    </div>
  )
}

function ReplayPageSkeleton() {
  return (
    <div className="space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-10 max-w-xl animate-pulse rounded-lg bg-neutral-800" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          'a',
          'b',
          'c',
          'd',
          'e',
          'f',
        ].map((k) => (
          <div
            key={k}
            className="h-28 animate-pulse rounded-2xl bg-neutral-900"
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-neutral-900" />

        <div className="h-72 animate-pulse rounded-2xl bg-neutral-900" />
      </div>
    </div>
  )
}

export default function ReplayPage() {
  const { id } = useParams<{
    id: string
  }>()

  const [payload, setPayload] =
    useState<InterviewReplayPayload | null>(
      null
    )

  const [loadError, setLoadError] =
    useState<string | null>(null)

  const [loading, setLoading] =
    useState(true)

  const events = useMemo(
    () =>
      payload
        ? buildTimelineEvents(
            payload.transcripts,

            payload.suggestions
          )
        : [],

    [payload]
  )

  const [playbackStep, setPlaybackStep] =
    useState(0)

  const [playing, setPlaying] =
    useState(false)

  const [autoScroll, setAutoScroll] =
    useState(true)

  const [jumpInput, setJumpInput] =
    useState('')

  const transcriptEndRef =
    useRef<HTMLDivElement>(null)

  const suggestionEndRef =
    useRef<HTMLDivElement>(null)

  useEffect(() => {
    let dead = false

    async function run() {
      if (!id) {
        setLoadError(
          'Missing interview id'
        )

        setLoading(false)

        return
      }

      try {
        setLoading(true)

        const data = await getInterview(id)

        if (!dead) {
          setPayload(data)

          setLoadError(null)
        }
      } catch {
        if (!dead) {
          setLoadError(
            'Interview could not be loaded.'
          )

          setPayload(null)
        }
      } finally {
        if (!dead) setLoading(false)
      }
    }

    run()

    return () => {
      dead = true
    }
  }, [id])

  useEffect(() => {
    setPlaybackStep(events.length)

    setPlaying(false)
  }, [events.length])

  useEffect(() => {
    if (!playing) return

    if (
      playbackStep >= events.length
    ) {
      setPlaying(false)

      return
    }

    const timer = window.setInterval(
      () => {
        setPlaybackStep((s) => {
          if (
            s >= events.length
          ) {
            setPlaying(false)

            return s
          }

          return s + 1
        })
      },

      750
    )

    return () =>
      window.clearInterval(timer)
  }, [
    playing,
    playbackStep,
    events.length,
  ])

  const visibleSlice = Math.min(
    playbackStep,

    events.length
  )

  const visibleEvents = events.slice(
    0,

    visibleSlice
  )

  const visibleTranscripts =
    visibleEvents.filter(
      (e): e is Extract<
        TimelineEvent,
        {
          kind: 'transcript'
        }
      > => e.kind === 'transcript'
    )

  const visibleSuggestions =
    visibleEvents.filter(
      (e): e is Extract<
        TimelineEvent,
        {
          kind: 'suggestion'
        }
      > => e.kind === 'suggestion'
    )

  const feedback = useMemo(() => {
    if (!payload) {
      return {
        strengths:
          [] as string[],

        weaknesses:
          [] as string[],

        recommendations:
          [] as string[],
      }
    }

    return deriveFeedback(
      payload.report ?? null,

      payload.replayMetrics,

      payload.fillerAnalytics
        .totalFillerOccurrences
    )
  }, [payload])

  const confidenceChartData = useMemo(
    () =>
      payload
        ? chartRowsFromMetrics(
            payload.confidenceHistory,

            'C'
          )
        : [],

    [payload]
  )

  const grammarChartData = useMemo(
    () =>
      payload
        ? chartRowsFromMetrics(
            payload.grammarHistory,

            'G'
          )
        : [],

    [payload]
  )

  const fillerChartData = useMemo(
    () =>
      payload ?
        payload.fillerTrend.map(
          (
            f: FillerTrendPoint
          ) => ({
            tick: `T${f.index + 1}`,

            fillers: f.fillerCount,
          })
        )
      : [],

    [payload]
  )

  const clarityChartData = useMemo(
    () =>
      payload
        ? chartRowsFromMetrics(
            payload.clarityHistory,

            'S'
          )
        : [],

    [payload]
  )

  const summaryCopy = payload
    ? `Session span ${formatDurationMs(
        payload.replayMetrics
          .durationEstimateMs
      )}; ${payload.transcripts.length} captions; ${payload.suggestions.length} copilot cues${payload.confidenceSummary?.dominantTone ? `; dominant tone ${payload.confidenceSummary.dominantTone}` : ''}.`
    : ''

  const handlePlayPause = () => {
    if (
      playbackStep >=
      events.length
    ) {
      setPlaybackStep(0)

      setPlaying(true)

      return
    }

    setPlaying((p) => !p)
  }

  const handleJumpToFraction =
    useCallback(
      (
        frac: number
      ) => {
        const step = Math.round(
          frac *

            Math.max(
              events.length,

              1
            )
        )

        setPlaybackStep(step)

        setPlaying(false)
      },

      [events.length]
    )

  const parseJumpClock =
    () => {
      const raw =
        jumpInput.trim()

      if (!raw || !payload) return

      const firstTs =
        events[0]?.ts ?? 0

      const day = new Date(firstTs)

      day.setHours(0, 0, 0, 0)

      const rx =
        /(\d{1,2}):(\d{2})(?:\s*(am|pm))?/i

      const match = rx.exec(raw)

      if (!match) return

      let h =
        Number(
          match[1]
        )

      const mins = Number(match[2])

      const mer =
        match[3]?.toLowerCase()

      if (mer === 'pm' && h < 12) {
        h += 12
      }

      if (mer === 'am' && h === 12) {
        h = 0
      }

      const target = new Date(
        day
      )

      target.setHours(h, mins, 0, 0)

      const targetTs =
        target.getTime()

      let best =
        0

      let bestDiff =
        Number.POSITIVE_INFINITY

      events.forEach((e, i) => {
        const d = Math.abs(
          e.ts - targetTs
        )

        if (d < bestDiff) {
          bestDiff = d

          best = i
        }
      })

      setPlaybackStep(
        best + 1
      )

      setPlaying(false)
    }

  useEffect(() => {
    if (
      !autoScroll ||
      !playing
    ) {
      return
    }

    transcriptEndRef.current?.scrollIntoView(
      {
        behavior: 'smooth',

        block: 'end',
      }
    )

    suggestionEndRef.current?.scrollIntoView(
      {
        behavior: 'smooth',

        block: 'end',
      }
    )
  }, [
    playing,

    playbackStep,

    autoScroll,

    visibleTranscripts.length,

    visibleSuggestions.length,
  ])

  const m = payload?.replayMetrics
    ?.averages

  const showEmptyCharts =
    !payload ||
    !payload.transcripts.length

  const maxFillerBars =
    Math.min(
      8,

      payload?.fillerAnalytics
        .breakdown.length ??
        0
    )

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Navbar />

        <ReplayPageSkeleton />
      </div>
    )
  }

  if (
    loadError ||
    !payload
  ) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Navbar />

        <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10">
            <ScrollText className="h-8 w-8 text-red-400" />
          </div>

          <h1 className="text-xl font-semibold">
            {loadError ??
              'Something went wrong'}
          </h1>

          <p className="mt-3 text-sm text-neutral-400">
            The replay link may be outdated or this session was
            removed.
          </p>

          <Link
            to="/reports"
            className="mt-8 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-medium hover:bg-white/15"
          >
            Back to reports
          </Link>
        </div>
      </div>
    )
  }

  const atEnd =
    playbackStep >= events.length &&
    events.length > 0

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Navbar />

      <div className="border-b border-white/10 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link
              to="/reports"
              className="mb-3 inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />

              Interview library
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Replay analytics
              </h1>

              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-mono text-neutral-400">
                {payload.meetingId ??
                  '(meeting id)'}
              </span>
            </div>

            <p className="mt-2 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
              <span>
                Started{' '}
                {formatClock(
                  payload.createdAt
                )}
              </span>

              <span className="inline-flex items-center gap-1">
                <Gauge className="h-3.5 w-3.5" />

                Playback {
                  playbackStep
                }

                /
                {

                    events.length
                  }{' '}
                events
              </span>

              {!showEmptyCharts &&
                atEnd && (
                  <span className="text-emerald-400/90">
                    Full session loaded
                  </span>
                )}
            </p>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Analytics summary */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <SummaryCard
            label="Avg confidence"
            value={m?.confidence ?? '—'}
          />

          <SummaryCard
            label="Grammar score"
            value={m?.grammar ?? '—'}
          />

          <SummaryCard
            label="Filler count"
            value={
              payload.fillerAnalytics
                .captionFillerSum
            }
            subtitle="Across captions"
          />

          <SummaryCard
            label="Communication"
            value={
              m?.communication ?? '—'
            }
          />

          <SummaryCard
            label="Technical depth"
            value={
              m?.technicalDepth ?? '—'
            }
          />

          <SummaryCard
            label="Speaking clarity"
            value={
              m?.speakingClarity ?? '—'
            }
          />
        </section>

        {/* Replay controls */}
        <section className="mt-8 rounded-2xl border border-white/10 bg-neutral-950/80 p-4 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePlayPause}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold shadow-lg shadow-indigo-900/30 transition hover:opacity-95"
              disabled={
                events.length === 0
              }
            >
              {playing ? (
                <>
                  <Pause className="h-4 w-4" />

                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />

                  Play
                </>
              )}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-400 select-none">
              <input
                type="checkbox"
                className="rounded border-neutral-700 bg-neutral-900"
                checked={autoScroll}
                onChange={(e) =>
                  setAutoScroll(
                    e.target
                      .checked
                  )
                }
              />

              Auto-scroll
            </label>
          </div>

          <div className="mt-4 flex min-w-[200px] flex-1 flex-col gap-2 sm:mt-0">
            <span className="text-[11px] uppercase tracking-wide text-neutral-500">
              Jump along timeline
            </span>

            <input
              type="range"
              min={0}
              max={
                Math.max(
                  events.length,

                  1
                )
              }
              value={
                playbackStep
              }
              onChange={(e) => {
                setPlaying(false)

                setPlaybackStep(
                  Number(
                    e.target.value
                  )
                )
              }}
              className="w-full accent-indigo-500"
            />

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Jump e.g. 10:22 AM"
                value={jumpInput}
                onChange={(e) =>
                  setJumpInput(
                    e.target.value
                  )
                }
                className="min-w-[160px] flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none placeholder:text-neutral-600"
              />

              <button
                type="button"
                onClick={
                  parseJumpClock
                }
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10"
              >
                Go
              </button>

              <button
                type="button"
                onClick={() =>
                  handleJumpToFraction(
                    0
                  )
                }
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10"
              >
                Start
              </button>

              <button
                type="button"
                onClick={() =>
                  handleJumpToFraction(
                    1
                  )
                }
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10"
              >
                End
              </button>
            </div>
          </div>
        </section>

        {/* Charts */}
        {!showEmptyCharts && (
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-neutral-950/70 p-5">
              <h3 className="mb-1 text-sm font-semibold">
                Confidence trend
              </h3>

              <p className="mb-4 text-[11px] text-neutral-500">
                Per finalized caption timeline
              </p>

              <div className="h-56">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <LineChart
                    margin={chartMargins}
                    data={
                      confidenceChartData
                    }
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                    />

                    <XAxis
                      dataKey="tick"
                      stroke="rgba(255,255,255,0.45)"
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                      interval="preserveStartEnd"
                    />

                    <YAxis
                      stroke="rgba(255,255,255,0.45)"
                      domain={[
                        0,

                        100,
                      ]}
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={{
                        ...tooltipSx,
                      }}
                      animationDuration={
                        200
                      }
                    />

                    <Line
                      connectNulls
                      type="monotone"
                      dataKey="score"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      dot={{
                        fill: '#22d3ee',

                        r: 3,
                      }}
                      activeDot={{
                        r: 5,
                      }}
                      isAnimationActive
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-950/70 p-5">
              <h3 className="mb-1 text-sm font-semibold">
                Grammar scores
              </h3>

              <p className="mb-4 text-[11px] text-neutral-500">
                Same caption index axis
              </p>

              <div className="h-56">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <LineChart
                    margin={chartMargins}
                    data={
                      grammarChartData
                    }
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                    />

                    <XAxis
                      dataKey="tick"
                      stroke="rgba(255,255,255,0.45)"
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <YAxis
                      stroke="rgba(255,255,255,0.45)"
                      domain={[
                        0,

                        100,
                      ]}
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={{
                        ...tooltipSx,
                      }}
                      animationDuration={
                        200
                      }
                    />

                    <Line
                      connectNulls
                      type="monotone"
                      dataKey="score"
                      stroke="#a78bfa"
                      strokeWidth={2}
                      dot={{
                        fill: '#a78bfa',

                        r: 3,
                      }}
                      isAnimationActive
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-950/70 p-5">
              <h3 className="mb-1 text-sm font-semibold">
                Filler intensity
              </h3>

              <p className="mb-4 text-[11px] text-neutral-500">
                Fillers flagged per transcript entry
              </p>

              <div className="h-56">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    margin={{
                      ...chartMargins,

                      left: 0,
                    }}
                    data={
                      fillerChartData
                    }
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                    />

                    <XAxis
                      dataKey="tick"
                      stroke="rgba(255,255,255,0.45)"
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <YAxis
                      stroke="rgba(255,255,255,0.45)"
                      allowDecimals={
                        false
                      }
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={{
                        ...tooltipSx,
                      }}
                      animationDuration={
                        200
                      }
                    />

                    <Bar
                      dataKey="fillers"
                      fill="#fb923c"
                      radius={[
                        6,

                        6,

                        0,

                        0,
                      ]}
                      isAnimationActive
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-950/70 p-5">
              <h3 className="mb-1 text-sm font-semibold">
                Speaking clarity
              </h3>

              <p className="mb-4 text-[11px] text-neutral-500">
                        Clarity model per caption
              </p>

              <div className="h-56">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <LineChart
                    margin={chartMargins}
                    data={
                      clarityChartData
                    }
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                    />

                    <XAxis
                      dataKey="tick"
                      stroke="rgba(255,255,255,0.45)"
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <YAxis
                      stroke="rgba(255,255,255,0.45)"
                      domain={[
                        0,

                        100,
                      ]}
                      tick={{
                        fill: '#a3a3a3',

                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={{
                        ...tooltipSx,
                      }}
                      animationDuration={
                        200
                      }
                    />

                    <Line
                      connectNulls
                      type="monotone"
                      dataKey="score"
                      stroke="#4ade80"
                      strokeWidth={2}
                      dot={{
                        fill: '#4ade80',

                        r: 3,
                      }}
                      isAnimationActive
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {/* Timelines + filler / feedback */}
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
          <section className="flex min-h-[420px] flex-col rounded-2xl border border-white/10 bg-neutral-950/60 shadow-inner shadow-black/50">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Mic2 className="h-4 w-4 text-cyan-400" />

                Live transcript replay
              </h2>

              <span className="text-[11px] text-neutral-500">
                {visibleTranscripts.length}{' '}
                /
                {' '}

                {payload.transcripts.length}
              </span>
            </div>

            <div className="max-h-[620px] flex-1 space-y-3 overflow-y-auto p-4">
              {payload.transcripts
                .length === 0 && (
                <p className="py-16 text-center text-sm text-neutral-500">
                  No finalized transcripts yet for this interview.
                </p>
              )}

              {visibleTranscripts.map(
                (
                  e,

                  ii
                ) => {
                  const t =
                    e.transcript

                  return (
                    <div
                      key={`tr-${ii}-${formatClock(t.timestamp)}`}
                      style={{
                        animationDelay:
                          `${ii * 12}ms`,
                      }}
                      className="rounded-xl border border-white/8 bg-black/35 p-4 text-sm opacity-95 transition hover:border-white/15"
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-neutral-300">
                          [
                          {' '}

                          {formatClock(
                            t.timestamp
                          )}

                          {' '}
                          ]
                        </span>

                        <span className="font-semibold text-white">
                          {t.speaker}
                          :
                        </span>
                      </div>

                      <p className="leading-relaxed text-neutral-200">
                        {t.text}
                      </p>

                      {(t.confidenceScore !==
                        null &&
                        t.confidenceScore !==
                          undefined) ||
                      (t.grammarScore !==
                        null &&
                        t.grammarScore !==
                          undefined)
                        ?
                          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-neutral-500">
                            <span>
                              Confidence{' '}
                              <b className="text-cyan-400">
                                {
                                  t.confidenceScore ??
                                  '—'
                                }
                              </b>
                            </span>

                            <span>
                              Grammar{' '}
                              <b className="text-indigo-400">
                                {
                                  t.grammarScore ??
                                  '—'
                                }
                              </b>
                            </span>
                          </div>
                      :	null}
                    </div>
                  )
                }
              )}

              <div ref={transcriptEndRef} />
            </div>
          </section>

          <section className="flex min-h-[420px] flex-col rounded-2xl border border-white/10 bg-neutral-950/60 shadow-inner shadow-black/50">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <MessageSquareQuote className="h-4 w-4 text-violet-400" />

                AI suggestions replay
              </h2>

              <span className="text-[11px] text-neutral-500">
                {visibleSuggestions.length}{' '}
                /
                {' '}

                {payload.suggestions.length}
              </span>
            </div>

            <div className="max-h-[620px] flex-1 space-y-3 overflow-y-auto p-4">
              {payload.suggestions
                .length === 0 && (
                <p className="py-16 text-center text-sm text-neutral-500">
                  No AI cues were persisted for this session.
                </p>
              )}

              {visibleSuggestions.map(
                (
                  e,

                  si
                ) => {
                  const s =
                    e.suggestion

                  const badge =
                    s.category ??
                    'Copilot'

                  return (
                    <div
                      key={`sg-${si}-${formatClock(s.timestamp)}`}
                      style={{
                        animationDelay:
                          `${si * 12}ms`,
                      }}
                      className="rounded-xl border border-violet-500/25 bg-gradient-to-br from-violet-500/15 to-purple-950/40 p-4 text-sm transition"
                    >
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-white/55">
                          {formatClock(
                            s.timestamp
                          )}
                        </span>

                        <span className="rounded-full border border-white/15 bg-black/35 px-2 py-0.5 text-[10px] uppercase tracking-wide text-neutral-400">
                          {badge}
                        </span>
                      </div>

                      <div className="text-[11px] font-medium uppercase tracking-wider text-violet-200/85">
                        Suggestion:
                      </div>

                      <p className="mt-1 leading-relaxed text-white/92">
                        {s.text}
                      </p>
                    </div>
                  )
                }
              )}

              <div ref={suggestionEndRef} />
            </div>
          </section>
        </div>

        {/* Filler analysis */}
        <section className="mt-12 rounded-2xl border border-white/10 bg-neutral-950/70 p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Detected filler words
              </h2>

              <p className="mt-1 text-xs text-neutral-500">
                        Total flagged tokens:{' '}
                <b className="text-white">
                  {
                    payload.fillerAnalytics
                      .totalFillerOccurrences
                  }
                </b>

                {' '}
                        · summed caption counts:
                {' '}

                <b className="text-white">
                  {
                    payload.fillerAnalytics
                      .captionFillerSum
                  }
                </b>
              </p>
            </div>
          </div>

          {!maxFillerBars && (
            <p className="py-10 text-center text-sm text-neutral-500">
                      No fillers were detected in persisted captions — great pacing or a quiet mic.
            </p>
          )}

          {maxFillerBars >
            0 && (
            <div className="mt-6 space-y-2">
              {(() => {
                const slice =
                  payload.fillerAnalytics.breakdown.slice(
                    0,

                    maxFillerBars
                  )

                const denom =
                  Math.max(
                    1,

                    ...slice.map(
                      (b) => b.count
                    )
                  )

                return slice.map(
                  (item) => {
                  const width =
                    (item.count /
                      denom) *
                    100

                  return (
                    <div
                      key={item.word}
                      className="space-y-1"
                    >
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-neutral-200">
                          {
                            item.word
                          }
                        </span>

                        <span className="tabular-nums text-neutral-400">
                          {
                            item.count
                          }
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                          style={{
                            width:

                              `${Math.max(
                                6,

                                width
                              )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          )}
        </section>

        {/* Session summary + strengths */}
        <section className="mt-10 grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900/80 to-black/60 p-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-amber-300" />

              Session snapshot
            </div>

            <p className="text-sm leading-relaxed text-neutral-300">
              {summaryCopy ||
                'Insights will appear once data is analyzed.'}

              {' '}

              {payload.report
                ?.hiringRecommendation ?
                <>
                  Recommendation:{' '}
                  <strong className="text-white">
                    {
                      payload.report
                        .hiringRecommendation
                    }
                  </strong>
                  .
                </>
              :	null}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-6">
            <h3 className="text-sm font-semibold text-emerald-300">
              Strengths
            </h3>

            <ul className="mt-4 space-y-2">
              {feedback.strengths.map(
                (
                  item,

                  i
                ) => (
                  <li
                    key={`st-${i}`}
                    className="flex gap-2 text-xs text-neutral-200"
                  >
                    <span className="mt-0.5 text-emerald-400">
                      •
                    </span>

                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] p-6">
            <h3 className="text-sm font-semibold text-rose-300">
              Weaknesses
            </h3>

            <ul className="mt-4 space-y-2">
              {feedback.weaknesses.map(
                (
                  item,

                  i
                ) => (
                  <li
                    key={`wk-${i}`}
                    className="flex gap-2 text-xs text-neutral-200"
                  >
                    <span className="mt-0.5 text-rose-400">
                      •
                    </span>

                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>

            <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              Recommendations
            </h4>

            <ul className="mt-3 space-y-2">
              {feedback.recommendations.map(
                (
                  item,

                  i
                ) => (
                  <li
                    key={`rec-${i}`}
                    className="flex gap-2 text-[11px] text-neutral-200"
                  >
                    <span className="text-indigo-400">
                      {i +
                        1}
                      .
                    </span>

                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>
          </div>
        </section>

        {/* Bottom disclaimer */}
        <p className="mt-14 pb-16 text-center text-[11px] text-neutral-600">
                  Replay timelines use finalized MeetStream captions only — partial captions are deliberately excluded so production sessions stay truthful.
        </p>
      </main>
    </div>
  )
}
