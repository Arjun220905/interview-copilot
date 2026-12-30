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

export interface ReplayAnalytics {
  transcriptCount: number
  suggestionCount: number
  durationEstimateMs: number
}

// Scores for the candidate's own answers. Null when there was too little to score.
export interface ReportData {
  speaker: string | null
  answerCount: number
  wordCount: number
  communicationScore: number | null
  confidenceScore: number | null
  technicalScore: number | null
  grammarScore: number | null
  clarityScore: number | null
  confidenceRange: { low: number; high: number } | null
  fillerCount: number
  strengths: string[]
  weaknesses: string[]
  improvementSuggestions: string[]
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
  report: ReportData
  confidenceHistory: ConfidenceMetric[]
  grammarHistory: GrammarMetric[]
  clarityHistory: ClarityMetric[]
  fillerTrend: FillerTrendPoint[]
  fillerAnalytics: FillerAnalytics
  replayMetrics: ReplayAnalytics
}
