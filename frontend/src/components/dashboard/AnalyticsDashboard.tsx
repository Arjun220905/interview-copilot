import { useState, useEffect, memo } from 'react'
import { BarChart3, MessageSquare, Zap } from 'lucide-react'
import ScoreChart from './ScoreChart'
import TrendCard from './TrendCard'
import PerformanceHistory, { type PerformanceRecord } from './PerformanceHistory'
import type { ReportData } from '../../services/report.service'
import { getInterviews, generateReport } from '../../services/report.service'

interface ChartData {
  date: string
  score: number
}

function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true)
  const [communicationData, setCommunicationData] = useState<ChartData[]>([])
  const [confidenceData, setConfidenceData] = useState<ChartData[]>([])
  const [technicalData, setTechnicalData] = useState<ChartData[]>([])
  const [performanceRecords, setPerformanceRecords] = useState<PerformanceRecord[]>([])
  const [stats, setStats] = useState({
    totalInterviews: 0,
    avgCommunication: 0,
    avgConfidence: 0,
    avgTechnical: 0,
    communicationTrend: 0,
    confidenceTrend: 0,
    technicalTrend: 0
  })

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const interviews = await getInterviews()

        if (interviews.length === 0) {
          setLoading(false)
          return
        }

        // Fetch reports for all interviews
        const reportsPromises = interviews.slice(0, 10).map(interview =>
          generateReport(interview._id).catch(() => null)
        )
        const reports = (await Promise.all(reportsPromises)).filter(Boolean) as ReportData[]

        if (reports.length === 0) {
          setLoading(false)
          return
        }

        // Process chart data
        const commData: ChartData[] = []
        const confData: ChartData[] = []
        const techData: ChartData[] = []
        const perfRecords: PerformanceRecord[] = []

        reports.forEach((report, index) => {
          const date = new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

          commData.push({ date, score: report.communicationScore })
          confData.push({ date, score: report.confidenceScore })
          techData.push({ date, score: report.technicalScore })

          perfRecords.push({
            id: report._id,
            date: new Date(report.createdAt).toLocaleDateString(),
            title: `Interview ${index + 1}`,
            communicationScore: report.communicationScore,
            confidenceScore: report.confidenceScore,
            technicalScore: report.technicalScore,
            overallScore: Math.round((report.communicationScore + report.confidenceScore + report.technicalScore) / 3)
          })
        })

        setCommunicationData(commData)
        setConfidenceData(confData)
        setTechnicalData(techData)
        setPerformanceRecords(perfRecords)

        // Calculate stats
        const avgComm = Math.round(commData.reduce((sum, d) => sum + d.score, 0) / commData.length)
        const avgConf = Math.round(confData.reduce((sum, d) => sum + d.score, 0) / confData.length)
        const avgTech = Math.round(techData.reduce((sum, d) => sum + d.score, 0) / techData.length)

        // Calculate trends (compare last vs first)
        const commTrend = commData.length > 1 ? Math.round(((commData[commData.length - 1].score - commData[0].score) / commData[0].score) * 100) : 0
        const confTrend = confData.length > 1 ? Math.round(((confData[confData.length - 1].score - confData[0].score) / confData[0].score) * 100) : 0
        const techTrend = techData.length > 1 ? Math.round(((techData[techData.length - 1].score - techData[0].score) / techData[0].score) * 100) : 0

        setStats({
          totalInterviews: interviews.length,
          avgCommunication: avgComm,
          avgConfidence: avgConf,
          avgTechnical: avgTech,
          communicationTrend: commTrend,
          confidenceTrend: confTrend,
          technicalTrend: techTrend
        })

      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setLoading(false)
      }
    }

    void fetchAnalytics()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-neutral-900 border border-white/10 rounded-2xl p-6 animate-pulse">
              <div className="h-4 bg-neutral-800 rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-neutral-800 rounded w-1/3"></div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-neutral-900 border border-white/10 rounded-2xl p-6 animate-pulse">
              <div className="h-48 bg-neutral-800 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (stats.totalInterviews === 0) {
    return (
      <div className="bg-neutral-900 border border-white/10 rounded-2xl p-12 text-center">
        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="w-10 h-10 text-white/40" />
        </div>
        <h3 className="text-xl font-semibold mb-2">No Analytics Yet</h3>
        <p className="text-white/60 mb-6">Complete your first interview to see performance analytics</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Trend Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <TrendCard
          title="Avg Communication"
          value={stats.avgCommunication}
          trend={stats.communicationTrend}
          color="cyan"
          icon={<MessageSquare className="w-6 h-6" />}
        />
        <TrendCard
          title="Avg Confidence"
          value={stats.avgConfidence}
          trend={stats.confidenceTrend}
          color="purple"
          icon={<Zap className="w-6 h-6" />}
        />
        <TrendCard
          title="Avg Technical"
          value={stats.avgTechnical}
          trend={stats.technicalTrend}
          color="green"
          icon={<BarChart3 className="w-6 h-6" />}
        />
      </div>

      {/* Score Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScoreChart
          data={communicationData}
          color="#06b6d4"
          title="Communication Trend"
        />
        <ScoreChart
          data={confidenceData}
          color="#a855f7"
          title="Confidence Trend"
        />
        <ScoreChart
          data={technicalData}
          color="#10b981"
          title="Technical Trend"
        />
      </div>

      {/* Performance History */}
      <PerformanceHistory records={performanceRecords} loading={false} />
    </div>
  )
}

export default memo(AnalyticsDashboard)
