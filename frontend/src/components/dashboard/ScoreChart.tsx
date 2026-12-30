import { memo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface ScoreChartProps {
  data: Array<{ date: string; score: number | null }>
  color: string
  title: string
}

function ScoreChart({ data, color, title }: ScoreChartProps) {
  return (
    <div className="bg-surface border border-line rounded-lg p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis 
            dataKey="date" 
            stroke="var(--color-muted)"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            stroke="var(--color-muted)"
            style={{ fontSize: '12px' }}
            domain={[0, 100]}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--color-surface)', 
              border: '1px solid var(--color-line)',
              borderRadius: '8px',
              color: 'var(--color-ink)'
            }}
          />
          <Line 
            type="linear"
            connectNulls
            dataKey="score" 
            stroke={color} 
            strokeWidth={2}
            dot={{ fill: color, r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default memo(ScoreChart)
