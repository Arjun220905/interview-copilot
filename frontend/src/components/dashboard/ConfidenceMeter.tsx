import { memo } from 'react'
import type { ConfidenceUpdate } from '../../types/confidence'

interface Props {
  data: ConfidenceUpdate | null
}

const TONE: Record<string, { label: string; low: boolean }> = {
  confident: { label: 'Confident', low: false },
  neutral: { label: 'Steady', low: false },
  hesitant: { label: 'Hesitant', low: true },
  nervous: { label: 'Nervous', low: true },
}

function ConfidenceMeter({ data }: Props) {
  const tone = TONE[data?.speakingTone ?? 'neutral'] ?? TONE.neutral
  const history = data?.session.recentHistory ?? []

  return (
    <section className="rounded-lg bg-surface p-5">
      <h2 className="text-lg font-semibold">Confidence</h2>
      {!data ? <p className="mt-2 text-muted">Scored after the first answer.</p> : (
        <>
          <div className="mt-2 flex items-end justify-between gap-4">
            <p>
              <span className="block text-4xl font-semibold tabular-nums">{data.confidenceScore}</span>
              <span className={`text-sm ${tone.low ? 'text-warn' : 'text-accent'}`}>{tone.label}</span>
            </p>
            <div className="flex h-14 flex-1 items-end justify-end gap-1" role="img" aria-label={`Recent scores: ${history.map((point) => point.score).join(', ')}`}>
              {history.map((point, i) => (
                <span
                  key={i}
                  className={`w-3 rounded-t-sm ${point.score < 55 ? 'bg-[#e5a51b]' : 'bg-accent'}`}
                  style={{ height: `${Math.max(4, point.score)}%` }}
                />
              ))}
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">
            Low {data.session.lowestConfidence}, average {data.session.averageConfidence}, best {data.session.peakConfidence}
          </p>
          {data.confidenceFactors.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm text-muted">
              {data.confidenceFactors.slice(0, 4).map((factor) => <li key={factor}>{factor}</li>)}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

export default memo(ConfidenceMeter)
