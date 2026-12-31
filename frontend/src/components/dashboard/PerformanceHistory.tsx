import { memo } from 'react'
import { Calendar, TrendingUp } from 'lucide-react'

export interface PerformanceRecord {
  id: string
  date: string
  title: string
  communicationScore: number | null
  confidenceScore: number | null
  technicalScore: number | null
  overallScore: number | null
}

interface PerformanceHistoryProps {
  records: PerformanceRecord[]
  loading?: boolean
}

function PerformanceHistory({ records, loading }: PerformanceHistoryProps) {
  if (loading) {
    return (
      <div className="bg-surface border border-line rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-6">All sessions</h3>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-wash rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (records.length === 0) {
    return (
      <div className="bg-surface border border-line rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-6">All sessions</h3>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-wash flex items-center justify-center mb-4">
            <Calendar className="w-8 h-8 text-muted" />
          </div>
          <p className="text-muted">No interview history yet</p>
          <p className="text-muted text-sm mt-2">Complete your first interview to see analytics</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-line rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">All sessions</h3>
        <div className="flex items-center gap-2 text-sm text-muted">
          <TrendingUp className="w-4 h-4" />
          <span>{records.length === 1 ? '1 interview' : `Last ${records.length} interviews`}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-line">
              <th className="text-left py-3 px-4 text-sm font-medium text-muted">Date</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-muted">Interview</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-muted">Communication</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-muted">Confidence</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-muted">Technical detail</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-muted">Overall</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b border-line hover:bg-wash transition-colors">
                <td className="py-4 px-4 text-sm text-ink">{record.date}</td>
                <td className="py-4 px-4 text-sm text-ink font-medium">{record.title}</td>
                <td className="py-4 px-4 text-right">
                  <span className="font-semibold tabular-nums">
                    {record.communicationScore ?? '–'}
                  </span>
                </td>
                <td className="py-4 px-4 text-right">
                  <span className="font-semibold tabular-nums">
                    {record.confidenceScore ?? '–'}
                  </span>
                </td>
                <td className="py-4 px-4 text-right">
                  <span className="font-semibold tabular-nums">
                    {record.technicalScore ?? '–'}
                  </span>
                </td>
                <td className="py-4 px-4 text-right">
                  <span className="font-bold tabular-nums">
                    {record.overallScore ?? '–'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default memo(PerformanceHistory)
