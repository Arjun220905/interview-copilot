import { userRoom } from '../middleware/auth.js'
import { Server } from 'socket.io'
import { analyzeSpeech, SessionAnalyticsAccumulator } from './speech-analysis.service.js'
import { calculateConfidence, ConfidenceAccumulator } from './confidence.service.js'

/*
========================================
TYPES
========================================
*/

interface Caption {
  captionId: number | null

  version: number | null

  speaker: string

  text: string

  timestamp: number
}

/*
========================================
Per MeetStream bot (meetingId = bot_id) — isolated transcription state.

Prevents global singleton activeInterview clashes when multiple demos overlap
or the server caches caption ids across bots.
========================================
*/

class SessionTrack {
  partialCaptions: Map<number, Caption> =
    new Map()

  debounceTimers: Map<
    number,

    NodeJS.Timeout
  > = new Map()

  finalizedTexts: Set<string> =
    new Set()

  analytics =
    new SessionAnalyticsAccumulator()

  confidence =
    new ConfidenceAccumulator()

  ownerId: string | null = null
  interviewDoc: unknown = null
}

/*
========================================
TRANSCRIPT MANAGER CLASS
========================================
*/

export class TranscriptManager {
  private io: Server

  /**
   * One track per MeetStream bot_id (stored as Interview.meetingId).
   */

  private sessionTracks =
    new Map<
      string,

      SessionTrack
    >()

  // Configuration

  private readonly DEBOUNCE_DELAY = 2000 // 2 seconds

  private readonly MIN_TEXT_LENGTH = 8

  constructor(io: Server) {
    this.io = io
  }

  private sessionKey(botId: string | null): string {
    const s =
      botId ?
        String(botId).trim()
      : ''

    return s ?
        s
      : '_no_bot'
  }

  private getOrCreateTrack(
    botId: string | null
  ): SessionTrack {
    const key =
      this.sessionKey(botId)

    let track =
      this.sessionTracks.get(key)

    if (!track) {
      track =
        new SessionTrack()

      this.sessionTracks.set(
        key,

        track
      )
    }

    return track
  }

  /*
  ========================================
  Bind Mongo interview document to bot — must be called before captions persist
    
  ========================================
  */

  bindInterviewForBot(
    botId: string | null,

    interview: { get(path: string): unknown }
  ): void {
    const track =
      this.getOrCreateTrack(
        botId
      )

    const owner = interview.get('userId')
    track.ownerId = owner ? String(owner) : null
    track.interviewDoc =
      interview
  }

  /** @deprecated Prefer bindInterviewForBot. */
  updateActiveInterview(interview: { get(path: string): unknown }, fallbackBotKey: string | null = null) {
    this.bindInterviewForBot(fallbackBotKey, interview)
  }

  /*
  ========================================
  PROCESS INCOMING CAPTION
  ========================================
  */

  processCaption(
    botId: string | null,

    captionId: number | null,

    version: number | null,

    speaker: string,

    text: string
  ): boolean {
    if (
      botId ==
        null ||
      !String(botId).trim()
    ) {
      console.warn(
        '⚠️  Caption missing MeetStream bot_id — using fallback session key `_no_bot` (persistence unreliable)'
      )
    }

    const track =
      this.getOrCreateTrack(
        botId
      )

    if (
      !text ||
      text.trim().length <
        this.MIN_TEXT_LENGTH
    ) {
      return false
    }

    const cleanText =
      text.trim()

    /*
    ========================================
    VALIDATION — ignore if already finalized in THIS bot session
    
    ========================================
    */

    if (
      track.finalizedTexts.has(
        cleanText
      )
    ) {
      console.log(
        '⏭️  Skipping duplicate finalized text (session scope)'
      )

      return false
    }

    /*
    ========================================
    HANDLE CAPTIONS WITHOUT ID (finalized)

    ========================================
    */

    if (
      captionId ===
        null ||

      captionId ===
        undefined
    ) {
      this.finalizeTranscript(
        botId,

        track,

        speaker,

        cleanText
      )

      return true
    }

    /*
    ========================================
    HANDLE PARTIAL CAPTIONS WITH ID

    ========================================
    */

    const existingCaption =
      track.partialCaptions.get(
        captionId
      )

    /*
    ========================================
    Check older version (ignore)

    ========================================
    */

    if (
      existingCaption &&
      version !== null &&

      version <
        existingCaption.version!
    ) {
      console.log(
        `⏭️  Skipping older version ${version} for caption ${captionId}`
      )

      return false
    }

    /*
    ========================================
    IDENTICAL TEXT (ignore)

    ========================================
    */

    if (
      existingCaption &&
      existingCaption.text ===
        cleanText
    ) {
      console.log(
        `⏭️  Skipping identical text for caption ${captionId}`
      )

      return false
    }

    const caption: Caption = {
      captionId,

      version,

      speaker,

      text:
        cleanText,

      timestamp:
        Date.now(),
    }

    track.partialCaptions.set(
      captionId,

      caption
    )

    /*
    ========================================
    EMIT REALTIME UPDATE — send only to the interview owner

    ========================================
    */

    if (track.ownerId) this.io.to(userRoom(track.ownerId)).emit(
      'transcript',

      {
        captionId,

        version,

        speaker,

        text:
          cleanText,

        timestamp:

            new Date().toISOString(),
      }
    )

    console.log(
      `📝 [${this.sessionKey(botId)}] partial caption ${captionId} v${version}: "${cleanText.substring(0, 50)}..."`
    )

    /*
    ========================================
    DEBOUNCE

    ========================================
    */

    this.scheduleFinalization(
      botId,

      track,

      captionId
    )

    return true
  }

  /*
  ========================================
  SCHEDULE FINALIZATION WITH DEBOUNCE

  ========================================
  */

  private scheduleFinalization(
    botId: string | null,

    track: SessionTrack,

    captionId: number
  ) {
    const existingTimer =
      track.debounceTimers.get(
        captionId
      )

    if (
      existingTimer
    ) {
      clearTimeout(
        existingTimer
      )
    }

    const timer =
      setTimeout(() => {
        this.finalizeCaption(
          botId,

          track,

          captionId
        )
      }, this.DEBOUNCE_DELAY)

    track.debounceTimers.set(
      captionId,

      timer
    )
  }

  /*
  ========================================
  FINALIZE CAPTION (after debounce)

  ========================================
  */

  private finalizeCaption(
    botId: string | null,

    track: SessionTrack,

    captionId: number
  ) {
    const caption =
      track.partialCaptions.get(
        captionId
      )

    if (
      !caption
    ) {
      return
    }

    console.log(
      `✅ [${this.sessionKey(botId)}] Finalizing caption ${captionId}: "${caption.text.substring(0, 50)}..."`
    )

    this.finalizeTranscript(
      botId,

      track,

      caption.speaker,

      caption.text
    )

    track.partialCaptions.delete(
      captionId
    )

    track.debounceTimers.delete(
      captionId
    )
  }

  /*
  ========================================
  FINALIZE TRANSCRIPT (save to Mongo + emit analysis)

  ========================================
  */

  private finalizeTranscript(
    botId: string | null,

    track: SessionTrack,

    speaker: string,

    text: string
  ) {
    if (
      track.finalizedTexts.has(
        text
      )
    ) {
      return
    }

    track.finalizedTexts.add(
      text
    )

    const result =
      analyzeSpeech(text)

    track.analytics.accumulate(
      result
    )

    const sessionAnalytics =
      track.analytics.getSessionAnalytics()

    if (track.ownerId) this.io.to(userRoom(track.ownerId)).emit(
      'speech-analysis',

      {
        fillerWords:
          result.fillerWords,

        fillerCount:
          result.fillerCount,

        grammarScore:
          result.grammarScore,

        clarityScore:
          result.clarityScore,

        session:

            sessionAnalytics,
      }
    )

    console.log(
      `🎯 Speech analysis — grammar: ${result.grammarScore}, clarity: ${result.clarityScore}, fillers: ${result.fillerCount}`
    )

    const confidence =
      calculateConfidence(text)

    track.confidence.accumulate(
      confidence
    )

    const sessionSummary =
      track.confidence.getSessionSummary()

    const recentHistory =
      track.confidence.getRecentHistory(
        20
      )

    if (track.ownerId) this.io.to(userRoom(track.ownerId)).emit(
      'confidence-update',

      {
        confidenceScore:
          confidence.confidenceScore,

        nervousnessLevel:
          confidence.nervousnessLevel,

        speakingTone:
          confidence.speakingTone,

        confidenceFactors:
          confidence.confidenceFactors,

        session: {

            ...sessionSummary,

            recentHistory,
          },
      }
    )

    const doc =
      track.interviewDoc as
        | {
            transcripts?:
              unknown[]
            suggestions?:
              unknown[]

            confidenceSummary?:
              unknown

            save: () =>
              Promise<unknown>
          }

        | null

      | undefined

    /*
    ========================================
    Mongo — finalized transcript snapshot

    ========================================
    */

    if (
      doc
    ) {
      if (
        !Array.isArray(doc.transcripts)
      ) {
        doc.transcripts = []
      }

      doc.transcripts.push({
        speaker,

        text,

        timestamp:

            new Date(),

        grammarScore:
          result.grammarScore,

        clarityScore:
          result.clarityScore,

        confidenceScore:
          confidence.confidenceScore,

        fillerCount:
          result.fillerCount,

        fillerWords:
          result.fillerWords,
      })

      doc.confidenceSummary =
        {

          averageConfidence:
            sessionSummary.averageConfidence,

          peakConfidence:

              sessionSummary.peakConfidence,

          lowestConfidence:

              sessionSummary.lowestConfidence,

          averageNervousness:

              sessionSummary.averageNervousness,

          dominantTone:

              sessionSummary.dominantTone,

          history:

              sessionSummary.history,

          updatedAt:

              new Date(),
        }

      doc
        .save()
        .catch((err: Error) => {
          console.error(
            'Failed to save transcript + confidence:',
            err
          )
        })

      console.log(
        `💾 [${this.sessionKey(botId)}] Saved finalized transcript to DB`
      )
    }

    /*
    ========================================
    
    ========================================
    */

    console.log(
      `💪 Confidence — score: ${confidence.confidenceScore}, tone: ${confidence.speakingTone}, nervousness: ${confidence.nervousnessLevel}`
    )
  }

  /*
  ========================================
  FORCE FINALIZE ALL PENDING (all bots)

  ========================================
  */

  forceFinalizePending() {
    console.log(
      `🔄 Force finalizing pending captions (${this.sessionTracks.size} bot session(s))`
    )

    for (const [key, track] of this.sessionTracks) {
      const botIdGuess =
        key === '_no_bot' ?
          null
        : key

      for (const [captionId, caption] of track.partialCaptions) {
        console.log(`     · ${key}: caption ${captionId}`)

        this.finalizeTranscript(
          botIdGuess,

          track,

          caption.speaker,

          caption.text
        )
      }

      track.partialCaptions.clear()

      for (const timer of track.debounceTimers.values()) {
        clearTimeout(timer)
      }

      track.debounceTimers.clear()
    }
  }

  /**
   * Flush debounced captions for one bot (e.g. MeetStream `bot.stopped`).
   */

  forceFinalizePendingForBot(
    botId: string | null
  ) {
    const key =
      this.sessionKey(botId)

    const track =
      this.sessionTracks.get(key)

    if (
      !track
    ) {
      return
    }

    const bid =
      key === '_no_bot' ?
        null
      : key

    for (const cap of track.partialCaptions.values()) {
      this.finalizeTranscript(
        bid,

        track,

        cap.speaker,

        cap.text
      )
    }

    track.partialCaptions.clear()

    for (const timer of track.debounceTimers.values()) {
      clearTimeout(timer)
    }

    track.debounceTimers.clear()
  }

  /*
  ========================================
  GET STATISTICS

  ========================================
  */

  getStats(ownerId?: string) {
    let activeSessions = 0
    let pending = 0

    let finalized = 0

    let timers = 0

    for (const tr of this.sessionTracks.values()) {
      if (ownerId && tr.ownerId !== ownerId) continue
      activeSessions++
      pending +=
        tr.partialCaptions.size

      finalized +=
        tr.finalizedTexts.size

      timers +=
        tr.debounceTimers.size
    }

    return {
      pendingCaptions:
        pending,

      finalizedCount:
        finalized,

      activeTimers:
        timers,

      activeBotSessions:
        activeSessions,
    }
  }

  /*
  ========================================
  CLEANUP

  ========================================
  */

  cleanup() {
    for (const [, track] of this.sessionTracks) {
      for (const timer of track.debounceTimers.values()) {
        clearTimeout(timer)
      }

      track.partialCaptions.clear()

      track.debounceTimers.clear()

      track.finalizedTexts.clear()

      track.analytics.reset()

      track.confidence.reset()
    }

    this.sessionTracks.clear()
  }
}
