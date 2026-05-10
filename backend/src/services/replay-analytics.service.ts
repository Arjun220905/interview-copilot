/*
========================================
REPLAY ANALYTICS — DERIVED FIELDS FOR
GET /api/interviews/:id
========================================
*/

type TranscriptDoc = {
  speaker?: string
  text?: string
  timestamp?: Date | string
  grammarScore?: number | null
  clarityScore?: number | null
  confidenceScore?: number | null
  fillerCount?: number
  fillerWords?: string[]
}

type SuggestionDoc = {
  text?: string
  timestamp?: Date | string
  category?: string
}

export interface ConfidenceTimelinePoint {
  index: number
  timestamp: string | null
  score: number | null
}

export interface GrammarTimelinePoint {
  index: number
  timestamp: string | null
  score: number | null
}

export interface ClarityTimelinePoint {
  index: number
  timestamp: string | null
  score: number | null
}

export interface FillerTimelinePoint {
  index: number
  timestamp: string | null
  fillerCount: number
}

export interface FillerAnalytics {
  totalFillerOccurrences: number
  captionFillerSum: number
  breakdown: Array<{ word: string; count: number }>
}

export interface ReplayMetricAverages {
  confidence: number | null
  grammar: number | null
  clarity: number | null
  communication: number | null
  technicalDepth: number | null
  speakingClarity: number | null
}

export interface ReplayMetrics {
  transcriptCount: number
  suggestionCount: number
  durationEstimateMs: number
  averages: ReplayMetricAverages
}

function toIso(ts: unknown): string | null {
  if (!ts) return null
  try {
    return new Date(ts as Date | string).toISOString()
  } catch {
    return null
  }
}

function meanRounded(
  values: number[]
): number | null {
  if (!values.length) return null

  return Math.round(
    values.reduce((a, b) => a + b, 0) /
      values.length
  )
}

function aggregateFillers(
  transcripts: TranscriptDoc[]
): FillerAnalytics {
  const tally = new Map<string, number>()
  let occurrences = 0
  let captionSum = 0

  for (const t of transcripts) {
    captionSum +=
      typeof t.fillerCount === 'number'
        ? t.fillerCount
        : 0

    const words =
      Array.isArray(t.fillerWords) ?
        t.fillerWords
      : []

    for (const raw of words) {
      const w = String(raw)
        .toLowerCase()
        .trim()

      if (!w) continue

      occurrences += 1
      tally.set(
        w,
        (tally.get(w) || 0) + 1
      )
    }
  }

  const breakdown = [...tally.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({
      word,
      count,
    }))

  return {
    totalFillerOccurrences: occurrences,
    captionFillerSum: captionSum,
    breakdown,
  }
}

export function enrichInterviewForReplay(
  interview: Record<
    string,
    unknown
  >
): Record<string, unknown> {
  const rawTranscripts =
    (interview.transcripts as TranscriptDoc[]) ??
    []

  const transcripts =
    [...rawTranscripts].sort(
      (
        a: TranscriptDoc,
        b: TranscriptDoc
      ) =>
        new Date(
          String(a.timestamp ?? 0)
        ).getTime() -
        new Date(
          String(b.timestamp ?? 0)
        ).getTime()
    )

  const rawSuggestions =
    (interview.suggestions as SuggestionDoc[]) ??
    []

  const suggestions =
    [...rawSuggestions].sort(
      (
        a: SuggestionDoc,
        b: SuggestionDoc
      ) =>
        new Date(
          String(a.timestamp ?? 0)
        ).getTime() -
        new Date(
          String(b.timestamp ?? 0)
        ).getTime()
    )

  const confidenceHistory: ConfidenceTimelinePoint[] =
    transcripts.map(
      (t: TranscriptDoc, index: number) => ({
        index,
        timestamp: toIso(
          t.timestamp
        ),
        score:
          typeof t.confidenceScore === 'number'
            ? t.confidenceScore
            : null,
      })
    )

  const grammarHistory: GrammarTimelinePoint[] =
    transcripts.map(
      (t: TranscriptDoc, index: number) => ({
        index,
        timestamp: toIso(
          t.timestamp
        ),
        score:
          typeof t.grammarScore === 'number'
            ? t.grammarScore
            : null,
      })
    )

  const clarityHistory: ClarityTimelinePoint[] =
    transcripts.map(
      (t: TranscriptDoc, index: number) => ({
        index,
        timestamp: toIso(
          t.timestamp
        ),
        score:
          typeof t.clarityScore === 'number'
            ? t.clarityScore
            : null,
      })
    )

  const fillerPerCaption: FillerTimelinePoint[] =
    transcripts.map(
      (t: TranscriptDoc, index: number) => ({
        index,
        timestamp: toIso(
          t.timestamp
        ),
        fillerCount:
          typeof t.fillerCount === 'number'
            ? t.fillerCount
            : 0,
      })
    )

  const fillerAnalytics =
    aggregateFillers(transcripts)

  const first = transcripts[0]
  const last =
    transcripts[transcripts.length - 1]

  const durationEstimateMs =
    first &&
    last &&
    first.timestamp &&
    last.timestamp
      ? new Date(
          String(last.timestamp)
        ).getTime() -
        new Date(
          String(first.timestamp)
        ).getTime()
      : 0

  const confidenceVals =
    transcripts
      .map((t) => t.confidenceScore)
      .filter(
        (v): v is number =>
          typeof v === 'number'
      )

  const grammarVals =
    transcripts
      .map((t) => t.grammarScore)
      .filter(
        (v): v is number =>
          typeof v === 'number'
      )

  const clarityVals =
    transcripts
      .map((t) => t.clarityScore)
      .filter(
        (v): v is number =>
          typeof v === 'number'
      )

  const avgConf =
    meanRounded(confidenceVals)
  const avgGram =
    meanRounded(grammarVals)
  const avgClr =
    meanRounded(clarityVals)

  const communicationScore =
    avgGram !== null || avgClr !== null
      ? meanRounded([
          ...(avgGram !== null ?
            [avgGram]
          : []),
          ...(avgClr !== null ?
            [avgClr]
          : []),
        ])
      : null

  const technicalDepthScore =
    avgGram !== null && avgConf !== null
      ? meanRounded([
          avgGram,
          avgConf,
        ])
      : (avgGram ?? avgConf ?? null)

  const replayMetrics: ReplayMetrics = {
    transcriptCount: transcripts.length,
    suggestionCount: suggestions.length,
    durationEstimateMs,
    averages: {
      confidence: avgConf,
      grammar: avgGram,
      clarity: avgClr,
      communication: communicationScore,
      technicalDepth: technicalDepthScore,
      speakingClarity: avgClr,
    },
  }

  /*
  ========================================
  grammarAnalytics — timeline +
  session rollup for frontend charts
  ========================================
  */

  const grammarAnalytics = {
    timeline: grammarHistory,
    sessionAverage: avgGram,
  }

  return {
    ...interview,
    transcripts,
    suggestions,
    confidenceHistory,
    grammarHistory,
    clarityHistory,
    fillerTrend: fillerPerCaption,
    grammarAnalytics,
    fillerAnalytics,
    replayMetrics,
  }
}
