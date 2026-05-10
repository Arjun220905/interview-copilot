/*
========================================
SPEECH ANALYSIS SERVICE
Runs only on finalized captions — never on partials.
No DB writes here; caller decides what to persist.
========================================
*/

export interface SpeechAnalysisResult {
  fillerWords: string[]       // which filler words were found in this text
  fillerCount: number         // total fillers in this text
  grammarScore: number        // 0–100 for this text
  clarityScore: number        // 0–100 for this text
}

export interface SessionAnalytics {
  totalFillerCount: number
  fillerFrequencyPerMinute: number
  fillerWordBreakdown: Record<string, number>  // { "um": 4, "like": 2, ... }
  grammarScore: number        // rolling average
  clarityScore: number        // rolling average
  trend: 'improving' | 'declining' | 'stable'
}

// Filler words to detect (lowercase, word-boundary matched)
const FILLER_WORDS = [
  'um', 'uh', 'like', 'basically', 'actually',
  'you know', 'kinda', 'kind of', 'sort of', 'right',
  'literally', 'honestly', 'obviously'
]

/*
========================================
ANALYZE A SINGLE FINALIZED CAPTION
========================================
*/

export function analyzeSpeech(text: string): SpeechAnalysisResult {
  const lower = text.toLowerCase()
  const words = lower.split(/\s+/).filter(Boolean)
  const wordCount = words.length

  // Detect filler words (multi-word phrases checked first)
  const foundFillers: string[] = []

  for (const filler of FILLER_WORDS) {
    // Use word-boundary regex for single words, substring for phrases
    const pattern = filler.includes(' ')
      ? new RegExp(filler.replace(/\s+/g, '\\s+'), 'g')
      : new RegExp(`\\b${filler}\\b`, 'g')

    const matches = lower.match(pattern)
    if (matches) {
      matches.forEach(() => foundFillers.push(filler))
    }
  }

  const fillerCount = foundFillers.length

  // Grammar score: penalise filler density and repeated consecutive words
  const fillerDensity = wordCount > 0 ? fillerCount / wordCount : 0
  const repeatedWords = countRepeatedConsecutiveWords(words)
  const grammarScore = Math.max(
    0,
    Math.round(100 - fillerDensity * 60 - repeatedWords * 5)
  )

  // Clarity score: reward longer complete sentences, penalise very short fragments
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0)
  const avgSentenceLength = sentences.length > 0
    ? wordCount / sentences.length
    : wordCount
  // Sweet spot: 8–20 words per sentence
  const lengthPenalty = avgSentenceLength < 4 ? 15 : avgSentenceLength > 30 ? 10 : 0
  const clarityScore = Math.max(
    0,
    Math.round(100 - fillerDensity * 50 - lengthPenalty - repeatedWords * 3)
  )

  return {
    fillerWords: foundFillers,
    fillerCount,
    grammarScore,
    clarityScore
  }
}

function countRepeatedConsecutiveWords(words: string[]): number {
  let count = 0
  for (let i = 1; i < words.length; i++) {
    if (words[i] === words[i - 1]) count++
  }
  return count
}

/*
========================================
SESSION ANALYTICS ACCUMULATOR
Tracks cumulative stats across all finalized captions.
One instance per active interview session.
========================================
*/

export class SessionAnalyticsAccumulator {
  private totalFillerCount = 0
  private fillerBreakdown: Record<string, number> = {}
  private grammarScores: number[] = []
  private clarityScores: number[] = []
  private sessionStartTime = Date.now()

  accumulate(result: SpeechAnalysisResult) {
    this.totalFillerCount += result.fillerCount

    for (const filler of result.fillerWords) {
      this.fillerBreakdown[filler] = (this.fillerBreakdown[filler] ?? 0) + 1
    }

    this.grammarScores.push(result.grammarScore)
    this.clarityScores.push(result.clarityScore)
  }

  getSessionAnalytics(): SessionAnalytics {
    const elapsedMinutes = Math.max(
      (Date.now() - this.sessionStartTime) / 60_000,
      0.1  // avoid division by zero in first few seconds
    )

    const grammarScore = average(this.grammarScores)
    const clarityScore = average(this.clarityScores)
    const trend = this.computeTrend()

    return {
      totalFillerCount: this.totalFillerCount,
      fillerFrequencyPerMinute: parseFloat(
        (this.totalFillerCount / elapsedMinutes).toFixed(2)
      ),
      fillerWordBreakdown: { ...this.fillerBreakdown },
      grammarScore,
      clarityScore,
      trend
    }
  }

  reset() {
    this.totalFillerCount = 0
    this.fillerBreakdown = {}
    this.grammarScores = []
    this.clarityScores = []
    this.sessionStartTime = Date.now()
  }

  // Compare last 3 scores vs previous 3 to determine trend
  private computeTrend(): 'improving' | 'declining' | 'stable' {
    const scores = this.clarityScores
    if (scores.length < 4) return 'stable'

    const recent = average(scores.slice(-3))
    const previous = average(scores.slice(-6, -3))
    const delta = recent - previous

    if (delta > 3) return 'improving'
    if (delta < -3) return 'declining'
    return 'stable'
  }
}

function average(nums: number[]): number {
  if (nums.length === 0) return 100
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
}
