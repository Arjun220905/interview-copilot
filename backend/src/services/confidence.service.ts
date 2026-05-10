/*
========================================
CONFIDENCE ANALYSIS SERVICE
Pure analysis — no DB writes, no side effects.
Called only on finalized captions by TranscriptManager.
========================================
*/

export interface ConfidenceResult {
  confidenceScore: number         // 0–100
  nervousnessLevel: number        // 0–100 (inverse of confidence)
  speakingTone: string            // 'confident' | 'neutral' | 'hesitant' | 'nervous'
  confidenceFactors: string[]     // human-readable reasons
}

export interface ConfidenceSnapshot {
  score: number
  timestamp: number               // ms epoch — for history graph x-axis
}

export interface ConfidenceSessionSummary {
  averageConfidence: number
  peakConfidence: number
  lowestConfidence: number
  averageNervousness: number
  dominantTone: string
  history: ConfidenceSnapshot[]   // replay-ready time series
}

// ─── Negative signals ────────────────────────────────────────────────────────
const UNCERTAINTY_PHRASES = [
  'i think', 'i guess', 'i believe', 'maybe', 'perhaps', 'probably',
  'not sure', "i'm not sure", 'i don\'t know', 'kind of', 'sort of',
  'i mean', 'you know', 'like i said', 'if that makes sense'
]

const HESITATION_WORDS = ['um', 'uh', 'er', 'hmm', 'uhh', 'umm']

// ─── Positive signals ─────────────────────────────────────────────────────────
const CONFIDENCE_PHRASES = [
  'i know', 'i am', "i'm confident", 'definitely', 'absolutely',
  'certainly', 'clearly', 'i have', 'i built', 'i designed',
  'i implemented', 'i led', 'i achieved', 'i solved', 'i created',
  'the solution is', 'the approach is', 'specifically', 'precisely'
]

/*
========================================
CALCULATE CONFIDENCE FOR ONE CAPTION
========================================
*/

export function calculateConfidence(text: string): ConfidenceResult {
  const lower = text.toLowerCase()
  const words = lower.split(/\s+/).filter(Boolean)
  const wordCount = Math.max(words.length, 1)
  const factors: string[] = []

  // ── Count negative signals ──────────────────────────────────────────────────
  let uncertaintyHits = 0
  for (const phrase of UNCERTAINTY_PHRASES) {
    const pattern = new RegExp(
      phrase.includes(' ')
        ? phrase.replace(/\s+/g, '\\s+')
        : `\\b${phrase}\\b`,
      'g'
    )
    const hits = (lower.match(pattern) ?? []).length
    if (hits > 0) {
      uncertaintyHits += hits
      factors.push(`Uncertainty phrase: "${phrase}"`)
    }
  }

  let hesitationHits = 0
  for (const word of HESITATION_WORDS) {
    const hits = (lower.match(new RegExp(`\\b${word}\\b`, 'g')) ?? []).length
    hesitationHits += hits
  }
  if (hesitationHits > 0) {
    factors.push(`${hesitationHits} hesitation word${hesitationHits > 1 ? 's' : ''} detected`)
  }

  // Repeated words signal nervousness
  const repeatedCount = countRepeatedConsecutive(words)
  if (repeatedCount > 0) {
    factors.push(`${repeatedCount} repeated word${repeatedCount > 1 ? 's' : ''}`)
  }

  // ── Count positive signals ──────────────────────────────────────────────────
  let confidenceHits = 0
  for (const phrase of CONFIDENCE_PHRASES) {
    const pattern = new RegExp(
      phrase.includes(' ')
        ? phrase.replace(/\s+/g, '\\s+')
        : `\\b${phrase}\\b`,
      'g'
    )
    const hits = (lower.match(pattern) ?? []).length
    if (hits > 0) {
      confidenceHits += hits
      factors.push(`Confident phrase: "${phrase}"`)
    }
  }

  // Sentence structure: complete sentences ending with punctuation score higher
  const hasPunctuation = /[.!?]$/.test(text.trim())
  if (hasPunctuation) confidenceHits += 1

  // Adequate length (8–40 words) signals structured response
  if (wordCount >= 8 && wordCount <= 40) {
    confidenceHits += 1
    factors.push('Well-structured response length')
  }

  // ── Score calculation ───────────────────────────────────────────────────────
  const negativeDensity = (uncertaintyHits * 2 + hesitationHits + repeatedCount) / wordCount
  const positiveDensity = confidenceHits / wordCount

  const rawScore = 60                         // neutral baseline
    - Math.min(negativeDensity * 80, 50)      // max -50 from negatives
    + Math.min(positiveDensity * 60, 35)      // max +35 from positives

  const confidenceScore = Math.round(Math.max(10, Math.min(100, rawScore)))
  const nervousnessLevel = Math.round(100 - confidenceScore)

  const speakingTone = toneFromScore(confidenceScore)

  return { confidenceScore, nervousnessLevel, speakingTone, confidenceFactors: factors }
}

function toneFromScore(score: number): string {
  if (score >= 75) return 'confident'
  if (score >= 55) return 'neutral'
  if (score >= 35) return 'hesitant'
  return 'nervous'
}

function countRepeatedConsecutive(words: string[]): number {
  let count = 0
  for (let i = 1; i < words.length; i++) {
    if (words[i] === words[i - 1]) count++
  }
  return count
}

/*
========================================
CONFIDENCE ACCUMULATOR
One instance per active session — tracks history for graph + DB summary.
========================================
*/

export class ConfidenceAccumulator {
  private history: ConfidenceSnapshot[] = []
  private nervousnessScores: number[] = []
  private toneFrequency: Record<string, number> = {}

  accumulate(result: ConfidenceResult) {
    this.history.push({ score: result.confidenceScore, timestamp: Date.now() })
    this.nervousnessScores.push(result.nervousnessLevel)
    this.toneFrequency[result.speakingTone] =
      (this.toneFrequency[result.speakingTone] ?? 0) + 1
  }

  getSessionSummary(): ConfidenceSessionSummary {
    const scores = this.history.map((h) => h.score)

    return {
      averageConfidence: average(scores),
      peakConfidence: scores.length ? Math.max(...scores) : 0,
      lowestConfidence: scores.length ? Math.min(...scores) : 0,
      averageNervousness: average(this.nervousnessScores),
      dominantTone: this.getDominantTone(),
      history: [...this.history]
    }
  }

  // Returns the last N snapshots for the live sparkline
  getRecentHistory(n = 20): ConfidenceSnapshot[] {
    return this.history.slice(-n)
  }

  reset() {
    this.history = []
    this.nervousnessScores = []
    this.toneFrequency = {}
  }

  private getDominantTone(): string {
    const entries = Object.entries(this.toneFrequency)
    if (!entries.length) return 'neutral'
    return entries.sort((a, b) => b[1] - a[1])[0][0]
  }
}

function average(nums: number[]): number {
  if (!nums.length) return 0
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
}
