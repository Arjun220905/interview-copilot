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
    <div className="flex flex-col items-center rounded-lg bg-white/5 border border-white/8 px-3 py-2 min-w-[64px]">
      <span className={`text-sm font-semibold ${color}`}>{value}</span>
      <span className="text-[10px] text-white/40 mt-0.5 whitespace-nowrap">{label}</span>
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
    fetchInterviews()
  }, [])

  async function fetchInterviews() {
    try {
      setLoadingList(true)
      const data = await getInterviews()
      setInterviews(data.map(iv => ({ ...iv, reportData: null, reportLoading: false })))
    } catch {
      setError('Failed to load interviews')
    } finally {
      setLoadingList(false)
    }
  }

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

  const selectedInterview = interviews.find(iv => iv._id === selectedId)

  const getRecommendationColor = (rec: string) => {
    const l = rec.toLowerCase()
    if (l.includes('strong')) return 'text-emerald-400'
    if (l.includes('not')) return 'text-red-400'
    return 'text-amber-400'
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      {/* Page header */}
      <div className="border-b border-white/10 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Interview Reports</h1>
            <p className="text-neutral-400 mt-1">Review performance analytics and open full replay</p>
          </div>
          <button
            onClick={() => navigate('/session')}
            className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-sm transition-colors"
          >
            + New Session
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-3 rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-sm text-red-400">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-red-400/60 hover:text-red-400 text-xs">Dismiss</button>
          </div>
        )}

        {/* Loading skeleton */}
        {loadingList && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-white/10 bg-neutral-900 p-6 animate-pulse space-y-4">
                <div className="h-4 bg-neutral-800 rounded w-2/3" />
                <div className="h-3 bg-neutral-800 rounded w-1/3" />
                <div className="flex gap-2 mt-4">
                  {[1, 2, 3, 4].map(j => <div key={j} className="h-10 w-16 bg-neutral-800 rounded-lg" />)}
                </div>
                <div className="h-9 bg-neutral-800 rounded-lg mt-2" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loadingList && interviews.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-2xl bg-white/5 flex items-center justify-center mb-5">
              <FileText className="w-10 h-10 text-white/20" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No interview replays available yet</h2>
            <p className="text-white/40 text-sm max-w-sm mb-6">
              Complete an interview session to generate analytics and unlock the full replay experience.
            </p>
            <button
              onClick={() => navigate('/session')}
              className="px-6 py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-sm transition-colors"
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
                    className={`rounded-2xl border bg-neutral-900 p-6 flex flex-col gap-4 transition-all hover:border-white/20 ${
                      isSelected ? 'border-indigo-500/50 ring-1 ring-indigo-500/20' : 'border-white/10'
                    }`}
                  >
                    {/* Card header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-white">Interview {idx + 1}</h3>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-white/40">
                          <Calendar className="w-3 h-3" />
                          {formatDate(iv.createdAt)}
                        </div>
                      </div>
                      {iv.resumeMetadata && (
                        <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300 shrink-0">
                          Resume-Aware
                        </span>
                      )}
                    </div>

                    {/* Stat pills */}
                    <div className="flex flex-wrap gap-2">
                      <StatPill label="Confidence" value={confAvg ?? '—'} color="text-cyan-400" />
                      <StatPill label="Grammar" value={grammarAvg ?? '—'} color="text-indigo-400" />
                      <StatPill label="Clarity" value={clarityAvg ?? '—'} color="text-purple-400" />
                      <StatPill label="Fillers" value={fillers} color={fillers > 5 ? 'text-amber-400' : 'text-emerald-400'} />
                      <StatPill label="Duration" value={duration} color="text-white/60" />
                      <StatPill label="Captions" value={transcriptCount} color="text-white/60" />
                    </div>

                    {/* Confidence tone badge */}
                    {iv.confidenceSummary?.dominantTone && (
                      <div className="text-xs text-white/40">
                        Dominant tone: <span className="text-white/70 font-medium capitalize">{iv.confidenceSummary.dominantTone}</span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 mt-auto pt-2">
                      <button
                        onClick={() => navigate(`/replay/${iv._id}`)}
                        className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-indigo-500/20 border border-indigo-500/30 hover:bg-indigo-500/30 px-3 py-2.5 text-sm text-indigo-300 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Open Replay
                      </button>
                      <button
                        onClick={() => handleViewReport(iv._id)}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2.5 text-sm text-white/60 transition-colors"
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
              <div className="rounded-2xl border border-white/10 bg-neutral-950 p-8 space-y-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">AI Report — Interview {interviews.findIndex(iv => iv._id === selectedId) + 1}</h2>
                  <button onClick={() => { setSelectedId(null); setFullReport(null) }} className="text-white/40 hover:text-white/70 text-sm transition-colors">
                    Close ✕
                  </button>
                </div>

                {reportLoading && (
                  <div className="flex flex-col items-center py-16">
                    <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    <p className="mt-4 text-white/40 text-sm">Generating AI report...</p>
                  </div>
                )}

                {fullReport && !reportLoading && (
                  <>
                    {/* Score cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <ScoreCard title="Communication" score={fullReport.communicationScore} color="#8b5cf6" delay={0} />
                      <ScoreCard title="Confidence" score={fullReport.confidenceScore} color="#06b6d4" delay={100} />
                      <ScoreCard title="Technical Skills" score={fullReport.technicalScore} color="#10b981" delay={200} />
                    </div>

                    {/* Hiring recommendation */}
                    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
                      <div className="flex items-center gap-3 mb-2">
                        <Zap className="w-5 h-5 text-amber-400" />
                        <h3 className="font-semibold">Hiring Recommendation</h3>
                      </div>
                      <p className={`text-xl font-bold ${getRecommendationColor(fullReport.hiringRecommendation)}`}>
                        {fullReport.hiringRecommendation}
                      </p>
                    </div>

                    {/* Strengths / Weaknesses */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <MessageSquare className="w-4 h-4 text-emerald-400" />
                          <h3 className="font-semibold text-emerald-300">Strengths</h3>
                        </div>
                        <ul className="space-y-2">
                          {fullReport.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-white/70">
                              <span className="text-emerald-400 mt-0.5">•</span>{s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <BarChart3 className="w-4 h-4 text-red-400" />
                          <h3 className="font-semibold text-red-300">Areas for Improvement</h3>
                        </div>
                        <ul className="space-y-2">
                          {fullReport.weaknesses.map((w, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-white/70">
                              <span className="text-red-400 mt-0.5">•</span>{w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Improvement suggestions */}
                    <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <ChevronRight className="w-4 h-4 text-indigo-400" />
                        <h3 className="font-semibold text-indigo-300">Improvement Suggestions</h3>
                      </div>
                      <ol className="space-y-2">
                        {fullReport.improvementSuggestions.map((s, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm text-white/70">
                            <span className="text-indigo-400 font-mono shrink-0">{i + 1}.</span>{s}
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Open replay CTA */}
                    <div className="flex justify-end">
                      <button
                        onClick={() => navigate(`/replay/${selectedId}`)}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-sm font-medium transition-all"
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
