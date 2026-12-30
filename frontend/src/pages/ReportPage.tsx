import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getInterviews, generateReport } from '../services/report.service'
import type { Interview, ReportData } from '../services/report.service'
import Navbar from '../components/shared/Navbar'
import ScoreCard from '../components/shared/ScoreCard'
import { Play, FileText, Calendar, MessageSquare, Zap, BarChart3, ChevronRight, AlertCircle } from 'lucide-react'

interface InterviewWithReport extends Interview {
  reportData?: ReportData | null
  reportLoading?: boolean
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDuration(transcripts?: Interview['transcripts']) {
  if (!transcripts || transcripts.length < 2) return '—'
  const first = new Date(transcripts[0].timestamp).getTime()
  const last = new Date(transcripts[transcripts.length - 1].timestamp).getTime()
  const mins = Math.round((last - first) / 60000)
  return mins > 0 ? `${mins} min` : '< 1 min'
}

function avgScore(transcripts: Interview['transcripts'], key: 'grammarScore' | 'clarityScore' | 'confidenceScore') {
  if (!transcripts?.length) return null
  const vals = transcripts.map(t => t[key]).filter((v): v is number => v !== null && v !== undefined)
  if (!vals.length) return null
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
}

function totalFillers(transcripts: Interview['transcripts']) {
  if (!transcripts?.length) return 0
  return transcripts.reduce((sum, t) => sum + (t.fillerCount ?? 0), 0)
}

function StatPill({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-wash border border-line px-3 py-2 min-w-[64px]">
      <span className={`text-sm font-semibold ${color}`}>{value}</span>
      <span className="text-xs text-muted mt-0.5 whitespace-nowrap">{label}</span>
    </div>
  )
}

export default function ReportPage() {
  const navigate = useNavigate()
  const [interviews, setInterviews] = useState<InterviewWithReport[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [fullReport, setFullReport] = useState<ReportData | null>(null)
  const [reportLoading, setReportLoading] = useState(false)

  useEffect(() => {
    async function fetchInterviews() {
      try {
        const data = await getInterviews()
        setInterviews(data.map(iv => ({ ...iv, reportData: null, reportLoading: false })))
      } catch {
        setError('Failed to load interviews')
      } finally {
        setLoadingList(false)
      }
    }

    void fetchInterviews()
  }, [])

  async function handleViewReport(id: string) {
    setSelectedId(id)
    setFullReport(null)
    setReportLoading(true)
    try {
      const data = await generateReport(id)
      setFullReport(data)
    } catch {
      setError('Failed to generate report')
    } finally {
      setReportLoading(false)
    }
  }

  const getRecommendationColor = (rec: string) => {
    const l = rec.toLowerCase()
    if (l.includes('strong')) return 'text-accent'
    if (l.includes('not')) return 'text-bad'
    return 'text-warn'
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />

      {/* Page header */}
      <div className="border-b border-line bg-paper">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Interview Reports</h1>
            <p className="text-muted mt-1">Review performance analytics and open full replay</p>
          </div>
          <button
            onClick={() => navigate('/session')}
            className="px-4 py-2 rounded-lg bg-accent text-white hover:bg-accent-strong text-sm transition-colors"
          >
            + New Session
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-3 rounded-lg bg-bad-soft border border-bad px-4 py-3">
            <AlertCircle className="w-4 h-4 text-bad shrink-0" />
            <p className="text-sm text-bad">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-bad hover:text-bad text-xs">Dismiss</button>
          </div>
        )}

        {/* Loading skeleton */}
        {loadingList && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-lg border border-line bg-surface p-6 animate-pulse space-y-4">
                <div className="h-4 bg-wash rounded w-2/3" />
                <div className="h-3 bg-wash rounded w-1/3" />
                <div className="flex gap-2 mt-4">
                  {[1, 2, 3, 4].map(j => <div key={j} className="h-10 w-16 bg-wash rounded-lg" />)}
                </div>
                <div className="h-9 bg-wash rounded-lg mt-2" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loadingList && interviews.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-lg bg-wash flex items-center justify-center mb-5">
              <FileText className="w-10 h-10 text-muted" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No interview replays available yet</h2>
            <p className="text-muted text-sm max-w-sm mb-6">
              Complete an interview session to generate analytics and unlock the full replay experience.
            </p>
            <button
              onClick={() => navigate('/session')}
              className="px-6 py-2.5 rounded-lg bg-accent text-white hover:bg-accent-strong text-sm transition-colors"
            >
              Start Your First Interview
            </button>
          </div>
        )}

        {/* Interview cards grid */}
        {!loadingList && interviews.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {interviews.map((iv, idx) => {
                const confAvg = iv.confidenceSummary?.averageConfidence ?? avgScore(iv.transcripts, 'confidenceScore')
                const grammarAvg = avgScore(iv.transcripts, 'grammarScore')
                const clarityAvg = avgScore(iv.transcripts, 'clarityScore')
                const fillers = totalFillers(iv.transcripts)
                const duration = formatDuration(iv.transcripts)
                const transcriptCount = iv.transcripts?.length ?? 0
                const isSelected = selectedId === iv._id

                return (
                  <div
                    key={iv._id}
                    className={`rounded-lg border bg-surface p-6 flex flex-col gap-4 transition-all hover:border-line ${
                      isSelected ? 'border-accent' : 'border-line'
                    }`}
                  >
                    {/* Card header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-ink">Interview {idx + 1}</h3>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-muted">
                          <Calendar className="w-3 h-3" />
                          {formatDate(iv.createdAt)}
                        </div>
                      </div>
                      {iv.resumeMetadata && (
                        <span className="rounded-full border border-accent bg-accent-soft px-2 py-0.5 text-xs text-accent shrink-0">
                          Resume-Aware
                        </span>
                      )}
                    </div>

                    {/* Stat pills */}
                    <div className="flex flex-wrap gap-2">
                      <StatPill label="Confidence" value={confAvg ?? '—'} color="text-accent" />
                      <StatPill label="Grammar" value={grammarAvg ?? '—'} color="text-accent" />
                      <StatPill label="Clarity" value={clarityAvg ?? '—'} color="text-accent" />
                      <StatPill label="Fillers" value={fillers} color={fillers > 5 ? 'text-warn' : 'text-accent'} />
                      <StatPill label="Duration" value={duration} color="text-muted" />
                      <StatPill label="Captions" value={transcriptCount} color="text-muted" />
                    </div>

                    {/* Confidence tone badge */}
                    {iv.confidenceSummary?.dominantTone && (
                      <div className="text-xs text-muted">
                        Dominant tone: <span className="text-muted font-medium capitalize">{iv.confidenceSummary.dominantTone}</span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 mt-auto pt-2">
                      <button
                        onClick={() => navigate(`/replay/${iv._id}`)}
                        className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-accent-soft border border-accent hover:bg-accent-soft px-3 py-2.5 text-sm text-accent transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Open Replay
                      </button>
                      <button
                        onClick={() => handleViewReport(iv._id)}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-wash hover:bg-wash px-3 py-2.5 text-sm text-muted transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Report
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Inline report panel */}
            {selectedId && (
              <div className="rounded-lg border border-line bg-paper p-8 space-y-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Report for Interview {interviews.findIndex(iv => iv._id === selectedId) + 1}</h2>
                  <button onClick={() => { setSelectedId(null); setFullReport(null) }} className="text-muted hover:text-muted text-sm transition-colors">
                    Close ✕
                  </button>
                </div>

                {reportLoading && (
                  <div className="flex flex-col items-center py-16">
                    <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                    <p className="mt-4 text-muted text-sm">Generating AI report...</p>
                  </div>
                )}

                {fullReport && !reportLoading && (
                  <>
                    {/* Score cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <ScoreCard title="Communication" score={fullReport.communicationScore} color="var(--color-accent)" delay={0} />
                      <ScoreCard title="Confidence" score={fullReport.confidenceScore} color="var(--color-accent)" delay={100} />
                      <ScoreCard title="Technical Skills" score={fullReport.technicalScore} color="var(--color-accent)" delay={200} />
                    </div>

                    {/* Hiring recommendation */}
                    <div className="rounded-lg border border-line bg-wash p-6">
                      <div className="flex items-center gap-3 mb-2">
                        <Zap className="w-5 h-5 text-warn" />
                        <h3 className="font-semibold">Hiring Recommendation</h3>
                      </div>
                      <p className={`text-xl font-bold ${getRecommendationColor(fullReport.hiringRecommendation)}`}>
                        {fullReport.hiringRecommendation}
                      </p>
                    </div>

                    {/* Strengths / Weaknesses */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="rounded-lg border border-accent bg-accent-soft p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <MessageSquare className="w-4 h-4 text-accent" />
                          <h3 className="font-semibold text-accent">Strengths</h3>
                        </div>
                        <ul className="space-y-2">
                          {fullReport.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted">
                              <span className="text-accent mt-0.5">•</span>{s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-bad bg-bad-soft p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <BarChart3 className="w-4 h-4 text-bad" />
                          <h3 className="font-semibold text-bad">Areas for Improvement</h3>
                        </div>
                        <ul className="space-y-2">
                          {fullReport.weaknesses.map((w, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted">
                              <span className="text-bad mt-0.5">•</span>{w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Improvement suggestions */}
                    <div className="rounded-lg border border-accent bg-accent-soft p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <ChevronRight className="w-4 h-4 text-accent" />
                        <h3 className="font-semibold text-accent">Improvement Suggestions</h3>
                      </div>
                      <ol className="space-y-2">
                        {fullReport.improvementSuggestions.map((s, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm text-muted">
                            <span className="text-accent font-mono shrink-0">{i + 1}.</span>{s}
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Open replay CTA */}
                    <div className="flex justify-end">
                      <button
                        onClick={() => navigate(`/replay/${selectedId}`)}
                        className="flex items-center gap-2 px-6 py-3 rounded-lg bg-accent text-white hover:bg-accent-strong text-sm font-medium transition-all"
                      >
                        <Play className="w-4 h-4" />
                        Open Full Replay
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
