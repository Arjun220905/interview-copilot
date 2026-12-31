import { memo } from 'react'

interface TrendCardProps {
  title: string
  value: string | number
  trend?: number
}

function TrendCard({ title, value, trend }: TrendCardProps) {
  const change = !trend ? 'No change since your first session'
    : `${trend > 0 ? 'Up' : 'Down'} ${Math.abs(trend)} ${Math.abs(trend) === 1 ? 'point' : 'points'} since your first session`

  return (
    <div className="border-t border-line pt-4">
      <h3 className="text-sm text-muted">{title}</h3>
      <p className="mt-1 text-4xl font-semibold tabular-nums">{value}</p>
      {trend !== undefined && <p className={`mt-1 text-sm ${trend < 0 ? 'text-warn' : 'text-muted'}`}>{change}</p>}
    </div>
  )
}

export default memo(TrendCard)
