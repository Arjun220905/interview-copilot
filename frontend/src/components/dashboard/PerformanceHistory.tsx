import { memo } from 'react'
import { Calendar, TrendingUp } from 'lucide-react'

export interface PerformanceRecord {
  id: string
  date: string
  title: string
  communicationScore: number
  confidenceScore: number
  technicalScore: number
  overallScore: number
}

interface PerformanceHistoryProps {
  records: PerformanceRecord[]
  loading?: boolean
}

function PerformanceHistory({ records, loading }: PerformanceHistoryProps) {
  if (loading) {
    return (
      <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6">
        <h3 className="text-xl font-semibold mb-6">Performance History</h3>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-neutral-800 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (records.length === 0) {
    return (
      <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6">
        <h3 className="text-xl font-semibold mb-6">Performance History</h3>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <Calendar className="w-8 h-8 text-white/40" />
          </div>
          <p className="text-white/60">No interview history yet</p>
          <p className="text-white/40 text-sm mt-2">Complete your first interview to see analytics</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Performance History</h3>
        <div className="flex items-center gap-2 text-sm text-white/60">
          <TrendingUp className="w-4 h-4" />
          <span>Last {records.length} interviews</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left py-3 px-4 text-sm font-medium text-white/60">Date</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-white/60">Interview</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-white/60">Communication</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-white/60">Confidence</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-white/60">Technical</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-white/60">Overall</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="py-4 px-4 text-sm text-white/80">{record.date}</td>
                <td className="py-4 px-4 text-sm text-white/90 font-medium">{record.title}</td>
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-cyan-500/20 text-cyan-400 font-semibold">
                    {record.communicationScore}
                  </span>
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-purple-500/20 text-purple-400 font-semibold">
                    {record.confidenceScore}
                  </span>
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-green-500/20 text-green-400 font-semibold">
                    {record.technicalScore}
                  </span>
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-indigo-500/20 text-indigo-400 font-bold">
                    {record.overallScore}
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
