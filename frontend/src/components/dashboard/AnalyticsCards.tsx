import { memo } from 'react'
import type { SessionAnalytics } from '../../types/speech-analysis'

interface Props {
  analytics: SessionAnalytics | null
}

const TREND = { improving: 'Improving', declining: 'Slipping', stable: 'Steady' } as const

function AnalyticsCards({ analytics }: Props) {
  const fillers = Object.entries(analytics?.fillerWordBreakdown ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  return (
    <section className="rounded-lg bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Speech</h2>
        {analytics && <span className="text-sm text-muted">{TREND[analytics.trend]}</span>}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {([['Grammar', analytics?.grammarScore], ['Clarity', analytics?.clarityScore], ['Fillers', analytics?.totalFillerCount]] as const).map(([label, value]) => (
          <div key={label}>
            <dd className="text-2xl font-semibold tabular-nums">{value ?? '–'}</dd>
            <dt className="text-sm text-muted">{label}</dt>
          </div>
        ))}
      </dl>
      {fillers.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="Filler words so far">
          {fillers.map(([word, count]) => (
            <li key={word}>
              <span className="rounded-sm bg-mark px-1.5 py-0.5">{word}</span>
              <span className="ml-1.5 tabular-nums text-muted">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default memo(AnalyticsCards)
