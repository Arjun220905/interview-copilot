import { memo } from 'react'
import type { SessionAnalytics } from '../../types/speech-analysis'

interface Props {
  analytics: SessionAnalytics | null
}

const TREND_CONFIG = {
  improving: { label: '↑ Improving', color: 'text-emerald-400' },
  declining:  { label: '↓ Declining', color: 'text-red-400' },
  stable:     { label: '→ Stable',    color: 'text-white/50' }
} as const

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
      <div
        className={`h-full rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  )
}

function AnalyticsCards({ analytics }: Props) {
  const grammar  = analytics?.grammarScore  ?? null
  const clarity  = analytics?.clarityScore  ?? null
  const fillers  = analytics?.totalFillerCount ?? null
  const freq     = analytics?.fillerFrequencyPerMinute ?? null
  const trend    = analytics?.trend ?? 'stable'
  const trendCfg = TREND_CONFIG[trend]

  // Top 3 filler words for the tooltip-style breakdown
  const topFillers = analytics
    ? Object.entries(analytics.fillerWordBreakdown)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([word, count]) => `"${word}" ×${count}`)
        .join('  ·  ')
    : null

  return (
    <section className="grid gap-4 md:grid-cols-3">

      {/* Grammar Score */}
      <article className="rounded-2xl border border-white/10 bg-gradient-to-b from-cyan-500/15 to-white/[0.03] p-5 shadow-xl shadow-black/30 backdrop-blur-xl sm:p-6">
        <p className="text-xs uppercase tracking-[0.14em] text-white/60">Grammar Score</p>
        <h3 className="mt-2 text-3xl font-semibold text-cyan-300">
          {grammar !== null ? `${grammar}%` : '—'}
        </h3>
        <ScoreBar value={grammar ?? 0} color="bg-cyan-400" />
        <p className={`mt-2 text-xs ${trendCfg.color}`}>
          {grammar !== null ? trendCfg.label : 'Waiting for speech...'}
        </p>
      </article>

      {/* Speaking Clarity */}
      <article className="rounded-2xl border border-white/10 bg-gradient-to-b from-violet-500/15 to-white/[0.03] p-5 shadow-xl shadow-black/30 backdrop-blur-xl sm:p-6">
        <p className="text-xs uppercase tracking-[0.14em] text-white/60">Speaking Clarity</p>
        <h3 className="mt-2 text-3xl font-semibold text-violet-300">
          {clarity !== null ? `${clarity}%` : '—'}
        </h3>
        <ScoreBar value={clarity ?? 0} color="bg-violet-400" />
        <p className={`mt-2 text-xs ${trendCfg.color}`}>
          {clarity !== null ? trendCfg.label : 'Waiting for speech...'}
        </p>
      </article>

      {/* Filler Words */}
      <article className="rounded-2xl border border-white/10 bg-gradient-to-b from-emerald-500/15 to-white/[0.03] p-5 shadow-xl shadow-black/30 backdrop-blur-xl sm:p-6">
        <p className="text-xs uppercase tracking-[0.14em] text-white/60">Filler Words</p>
        <h3 className="mt-2 text-3xl font-semibold text-emerald-300">
          {fillers !== null ? fillers : '—'}
        </h3>
        {freq !== null && (
          <p className="mt-1 text-xs text-white/50">{freq}/min</p>
        )}
        <p className="mt-3 text-xs text-emerald-200/70 truncate">
          {topFillers ?? 'No filler words detected yet'}
        </p>
      </article>

    </section>
  )
}

export default memo(AnalyticsCards)
