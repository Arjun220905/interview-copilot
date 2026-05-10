export interface TranscriptMessage {
  _id?: string
  speaker: string
  text: string
  timestamp: string
  grammarScore?: number | null
  clarityScore?: number | null
  confidenceScore?: number | null
  fillerCount?: number
  fillerWords?: string[]
}

export interface SuggestionData {
  _id?: string
  text: string
  timestamp: string
  category?: string
}

export interface ConfidenceMetric {
  index: number
  timestamp: string | null
  score: number | null
}

export interface GrammarMetric {
  index: number
  timestamp: string | null
  score: number | null
}

export interface ClarityMetric {
  index: number
  timestamp: string | null
  score: number | null
}

export interface FillerTrendPoint {
  index: number
  timestamp: string | null
  fillerCount: number
}

export interface FillerBreakdownItem {
  word: string
  count: number
}

export interface FillerAnalytics {
  totalFillerOccurrences: number
  captionFillerSum: number
  breakdown: FillerBreakdownItem[]
}

export interface ReplayMetricAverages {
  confidence: number | null
  grammar: number | null
  clarity: number | null
  communication: number | null
  technicalDepth: number | null
  speakingClarity: number | null
}

export interface ReplayAnalytics {
  transcriptCount: number
  suggestionCount: number
  durationEstimateMs: number
  averages: ReplayMetricAverages
}

export interface GrammarAnalyticsRollup {
  timeline: GrammarMetric[]
  sessionAverage: number | null
}

export interface StoredReportShape {
  communicationScore?: number
  confidenceScore?: number
  technicalScore?: number
  strengths?: string[]
  weaknesses?: string[]
  improvementSuggestions?: string[]
  hiringRecommendation?: string
}

export interface InterviewReplayPayload {
  _id: string
  userId?: string
  meetingId?: string
  createdAt: string
  updatedAt?: string
  transcripts: TranscriptMessage[]
  suggestions: SuggestionData[]
  confidenceSummary?: {
    averageConfidence?: number
    peakConfidence?: number
    lowestConfidence?: number
    averageNervousness?: number
    dominantTone?: string
    history?: Array<{ score: number; timestamp: number }>
  } | null
  report?: StoredReportShape | null
  confidenceHistory: ConfidenceMetric[]
  grammarHistory: GrammarMetric[]
  clarityHistory: ClarityMetric[]
  fillerTrend: FillerTrendPoint[]
  grammarAnalytics: GrammarAnalyticsRollup
  fillerAnalytics: FillerAnalytics
  replayMetrics: ReplayAnalytics
}
