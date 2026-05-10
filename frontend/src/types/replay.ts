import type { GeneratedQuestion, ResumeMetadata } from './resume'
import type { StoredReportShape } from './replay-analytics'

export interface ReplayTranscript {
  _id: string
  speaker: string
  text: string
  timestamp: string
  grammarScore: number | null
  clarityScore: number | null
  confidenceScore: number | null
  fillerCount: number
  fillerWords: string[]
}

export interface ReplayConfidenceSummary {
  averageConfidence: number
  peakConfidence: number
  lowestConfidence: number
  averageNervousness: number
  dominantTone: string
  history: Array<{ score: number; timestamp: number }>
  updatedAt: string
}

export interface ReplayInterview {
  _id: string
  meetingId: string
  createdAt: string
  updatedAt: string
  transcripts: ReplayTranscript[]
  suggestions: Array<{ text: string; timestamp: string }>
  confidenceSummary: ReplayConfidenceSummary | null
  resumeMetadata: ResumeMetadata | null
  resumeQuestions: GeneratedQuestion[]
  report: StoredReportShape | null
}

export interface TimelineMarker {
  index: number          // transcript index
  label: string
  type: 'positive' | 'negative' | 'neutral'
  icon: string
}

export interface ChartPoint {
  index: number
  label: string          // short transcript excerpt
  confidence: number | null
  grammar: number | null
  clarity: number | null
  fillerCount: number
}
