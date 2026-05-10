import { memo } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface TrendCardProps {
  title: string
  value: string | number
  trend?: number
  color: string
  icon?: React.ReactNode
}

function TrendCard({ title, value, trend, color, icon }: TrendCardProps) {
  const isPositive = trend && trend > 0
  const trendColor = isPositive ? 'text-green-400' : 'text-red-400'
  const bgGradient = `from-${color}-500/15 to-white/[0.03]`

  return (
    <div className={`rounded-2xl border border-white/10 bg-gradient-to-b ${bgGradient} p-6 backdrop-blur-xl hover:border-white/20 transition-all`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-white/60">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-white">{value}</h3>
          {trend !== undefined && (
            <div className={`flex items-center gap-1 mt-3 ${trendColor}`}>
              {isPositive ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span className="text-sm font-medium">
                {Math.abs(trend)}% {isPositive ? 'increase' : 'decrease'}
              </span>
            </div>
          )}
        </div>
        {icon && (
          <div className={`w-12 h-12 rounded-xl bg-${color}-500/20 flex items-center justify-center text-${color}-400`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(TrendCard)
