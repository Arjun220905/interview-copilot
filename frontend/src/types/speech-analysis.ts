export interface SessionAnalytics {
  totalFillerCount: number
  fillerFrequencyPerMinute: number
  fillerWordBreakdown: Record<string, number>
  grammarScore: number
  clarityScore: number
  trend: 'improving' | 'declining' | 'stable'
}

export interface SpeechAnalysisEvent {
  fillerWords: string[]
  fillerCount: number
  grammarScore: number
  clarityScore: number
  session: SessionAnalytics
}
