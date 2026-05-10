export interface ConfidenceSnapshot {
  score: number
  timestamp: number
}

export interface ConfidenceSessionSummary {
  averageConfidence: number
  peakConfidence: number
  lowestConfidence: number
  averageNervousness: number
  dominantTone: string
  history: ConfidenceSnapshot[]
  recentHistory: ConfidenceSnapshot[]
}

export interface ConfidenceUpdate {
  confidenceScore: number
  nervousnessLevel: number
  speakingTone: string
  confidenceFactors: string[]
  session: ConfidenceSessionSummary
}
