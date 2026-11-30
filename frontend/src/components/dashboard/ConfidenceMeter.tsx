import { memo, useMemo } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  YAxis,
  XAxis
} from 'recharts'
import type { ConfidenceUpdate } from '../../types/confidence'

interface Props {
  data: ConfidenceUpdate | null
}

// ─── Tone colour mapping ──────────────────────────────────────────────────────
const TONE_CONFIG: Record<string, { label: string; color: string; ring: string; bar: string }> = {
  confident: { label: 'Confident',  color: 'text-emerald-400', ring: '#34d399', bar: 'bg-emerald-400' },
  neutral:   { label: 'Neutral',    color: 'text-cyan-400',    ring: '#22d3ee', bar: 'bg-cyan-400'    },
  hesitant:  { label: 'Hesitant',   color: 'text-amber-400',   ring: '#fbbf24', bar: 'bg-amber-400'   },
  nervous:   { label: 'Nervous',    color: 'text-red-400',     ring: '#f87171', bar: 'bg-red-400'     },
}

// ─── Radial arc helpers ───────────────────────────────────────────────────────
const CX = 80
const CY = 80
const R  = 60
const STROKE = 10
const CIRCUMFERENCE = Math.PI * R   // half-circle arc length

function RadialGauge({ score, color }: { score: number; color: string }) {
  const filled = (score / 100) * CIRCUMFERENCE

  return (
    <svg width={160} height={96} viewBox="0 0 160 96" className="overflow-visible">
      {/* Track */}
      <path
        d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      {/* Fill */}
      <path
        d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
        style={{ transition: 'stroke-dasharray 0.7s ease, stroke 0.5s ease' }}
      />
      {/* Score label */}
      <text
        x={CX}
        y={CY - 6}
        textAnchor="middle"
        fill="white"
        fontSize={22}
        fontWeight={600}
      >
        {score}
      </text>
      <text x={CX} y={CY + 12} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize={11}>
        / 100
      </text>
    </svg>
  )
}

// ─── Custom sparkline tooltip ─────────────────────────────────────────────────
function SparkTooltip({ active, payload }: { active?: boolean; payload?: readonly { value?: number | string }[] }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-white/10 bg-black/80 px-2 py-1 text-xs text-white/80">
      {payload[0].value}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────
function ConfidenceMeter({ data }: Props) {
  const score      = data?.confidenceScore  ?? null
  const nervousness = data?.nervousnessLevel ?? null
  const tone       = data?.speakingTone     ?? 'neutral'
  const factors    = data?.confidenceFactors ?? []
  const session    = data?.session
  const toneCfg    = TONE_CONFIG[tone] ?? TONE_CONFIG.neutral

  // Build sparkline data — recharts needs objects
  const chartData = useMemo(
    () => (session?.recentHistory ?? []).map((pt, i) => ({ i, score: pt.score })),
    [session?.recentHistory]
  )

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold">Confidence Analysis</h2>
          <p className="text-xs text-white/50 mt-0.5">Live speech pattern detection</p>
        </div>
        {score !== null && (
          <span className={`rounded-full border border-white/10 px-3 py-1 text-xs font-medium ${toneCfg.color}`}>
            {toneCfg.label}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-6">

        {/* ── Left: radial gauge + session stats ── */}
        <div className="flex flex-col items-center gap-4">
          {score !== null ? (
            <RadialGauge score={score} color={toneCfg.ring} />
          ) : (
            <div className="flex h-24 w-40 items-center justify-center text-white/30 text-sm">
              Waiting...
            </div>
          )}

          {/* Session min / avg / peak */}
          {session && (
            <div className="grid grid-cols-3 gap-2 w-full text-center">
              {[
                { label: 'Low',  value: session.lowestConfidence,  color: 'text-red-400'     },
                { label: 'Avg',  value: session.averageConfidence,  color: 'text-cyan-400'    },
                { label: 'Peak', value: session.peakConfidence,     color: 'text-emerald-400' },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-lg bg-white/5 p-2">
                  <p className={`text-sm font-semibold ${color}`}>{value}</p>
                  <p className="text-[10px] text-white/40 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: sparkline + nervousness + factors ── */}
        <div className="flex flex-col gap-4">

          {/* Sparkline history */}
          <div>
            <p className="text-xs text-white/50 mb-2">Confidence history</p>
            {chartData.length >= 2 ? (
              <ResponsiveContainer width="100%" height={70}>
                <AreaChart data={chartData} margin={{ top: 2, right: 2, left: -30, bottom: 0 }}>
                  <defs>
                    <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={toneCfg.ring} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={toneCfg.ring} stopOpacity={0}    />
                    </linearGradient>
                  </defs>
                  <YAxis domain={[0, 100]} hide />
                  <XAxis dataKey="i" hide />
                  <Tooltip content={<SparkTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke={toneCfg.ring}
                    strokeWidth={2}
                    fill="url(#confGrad)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[70px] flex items-center justify-center text-white/20 text-xs">
                Collecting data...
              </div>
            )}
          </div>

          {/* Nervousness bar */}
          {nervousness !== null && (
            <div>
              <div className="flex justify-between text-xs text-white/50 mb-1">
                <span>Nervousness</span>
                <span>{nervousness}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-red-400 transition-all duration-700"
                  style={{ width: `${nervousness}%` }}
                />
              </div>
            </div>
          )}

          {/* Confidence factors */}
          {factors.length > 0 && (
            <div>
              <p className="text-xs text-white/50 mb-2">Detected signals</p>
              <ul className="space-y-1">
                {factors.slice(0, 4).map((f, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-white/60">
                    <span className={`mt-0.5 shrink-0 ${toneCfg.color}`}>•</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(ConfidenceMeter)
