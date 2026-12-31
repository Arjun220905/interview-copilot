import { useState, useEffect, memo } from 'react'
import ScoreChart from './ScoreChart'
import TrendCard from './TrendCard'
import PerformanceHistory, { type PerformanceRecord } from './PerformanceHistory'
import { getInterviews, type Interview } from '../../services/report.service'

type ScoreKey = 'communicationScore' | 'confidenceScore' | 'technicalScore'

const SCORES: Array<{ key: ScoreKey; title: string }> = [
  { key: 'communicationScore', title: 'Communication' },
  { key: 'confidenceScore', title: 'Confidence' },
  { key: 'technicalScore', title: 'Technical detail' },
]

function mean(values: Array<number | null>) {
  const scored = values.filter((v): v is number => v !== null)
  return scored.length ? Math.round(scored.reduce((sum, v) => sum + v, 0) / scored.length) : null
}

// Points gained or lost between the first and last scored sessions.
function change(values: Array<number | null>) {
  const scored = values.filter((v): v is number => v !== null)
  return scored.length > 1 ? scored[scored.length - 1] - scored[0] : undefined
}

function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [interviews, setInterviews] = useState<Interview[]>([])

  useEffect(() => {
    let cancelled = false
    getInterviews()
      // The API returns the newest session first; charts and trends read oldest to newest.
      .then((data) => { if (!cancelled) setInterviews(data.slice(0, 10).reverse()) })
      .catch(() => { if (!cancelled) setFailed(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const records: PerformanceRecord[] = interviews.map((interview, index) => {
    const { communicationScore, confidenceScore, technicalScore } = interview.report
    return {
      id: interview._id,
      date: new Date(interview.createdAt).toLocaleDateString(),
      title: `Interview ${index + 1}`,
      communicationScore,
      confidenceScore,
      technicalScore,
      overallScore: mean([communicationScore, confidenceScore, technicalScore]),
    }
  })

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-surface border border-line rounded-lg p-6 animate-pulse">
              <div className="h-4 bg-wash rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-wash rounded w-1/3"></div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-surface border border-line rounded-lg p-6 animate-pulse">
              <div className="h-48 bg-wash rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (failed) {
    return <p role="alert" className="rounded-md bg-bad-soft px-4 py-3 text-bad">Could not load your scores. Check your connection and try again.</p>
  }

  if (interviews.length === 0) {
    return (
      <div className="bg-surface border border-line rounded-lg p-8">
        
        <h3 className="text-xl font-semibold mb-2">No sessions yet</h3>
        <p className="text-muted mb-6">Your scores appear here after your first interview.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SCORES.map(({ key, title }) => {
          const values = records.map((record) => record[key])
          return <TrendCard key={key} title={title} value={mean(values) ?? '–'} trend={change(values)} />
        })}
      </div>

      {records.length > 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SCORES.map(({ key, title }) => (
            <ScoreChart
              key={key}
              title={title}
              color="var(--color-accent)"
              data={interviews.map((interview, index) => ({
                date: new Date(interview.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                score: records[index][key],
              }))}
            />
          ))}
        </div>
      )}

      {/* Performance History */}
      <PerformanceHistory records={records} loading={false} />
    </div>
  )
}

export default memo(AnalyticsDashboard)
