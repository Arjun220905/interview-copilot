import mongoose from 'mongoose'

import Interview from '../models/interview.model.js'

/*
========================================
In-memory refs for bots created on this Node process.

After restart we fall back to MongoDB by meetingId (MeetStream bot_id).
========================================
*/

const docsByMeetingId =
  new Map<string, mongoose.Document>()

/*
========================================
MEETSTREAM API — bot identifier on create bot response / webhooks
========================================
*/

export function extractBotIdFromMeetStreamPayload(
  data: unknown
): string | null {
  if (
    !data ||
    typeof data !== 'object'
  ) {
    return null
  }

  const o =
    data as Record<string, unknown>

  const tryVal =
    o.bot_id ??
    o.botId

  if (
    typeof tryVal === 'string' &&
    tryVal.trim()
  ) {
    return tryVal.trim()
  }

  const nested =
    o.bot &&
    typeof o.bot === 'object' ?
      (o.bot as Record<string, unknown>)
        .id
    : null

  return typeof nested ===
    'string' &&
    nested.trim() ?
      nested.trim()
  :	null
}

/*
========================================
PERSIST INTERVIEW WHEN BOT IS CREATED
========================================
*/

export async function createInterviewDocumentForLiveBot(opts: {
  meetingIdBot: string
  meetingUrl?: string | null
  userId?: mongoose.Types.ObjectId | null
}) {
  const {
    meetingIdBot,
    meetingUrl = null,

    userId = null,
  } = opts

  const payload: Record<
    string,
    unknown
  > = {
    meetingId: meetingIdBot,

    transcripts: [],

    suggestions: [],

    status: 'live',
  }

  if (userId) {
    payload.userId = userId
  }

  if (meetingUrl) {
    payload.meetingUrl = meetingUrl
  }

  const doc =
    await Interview.create(
      payload
    )

  docsByMeetingId.set(
    meetingIdBot,

    doc
  )

  return doc
}

/*
========================================
RESOLVE MONGOOSE DOC FOR WEBHOOKS (persist + captions)
========================================
*/

export async function resolveInterviewDocumentForWebhook(
  meetingIdBot: string | null
): Promise<
  mongoose.Document | null
> {
  if (
    !meetingIdBot ||
    !meetingIdBot.trim()
  ) {
    return null
  }

  const sid =
    meetingIdBot.trim()

  const cached =
    docsByMeetingId.get(sid)

  if (cached) {
    return cached
  }

  const dbDoc =
    await Interview.findOne(
      {
        meetingId: sid,
      }
    )

  if (
    dbDoc
  ) {
    docsByMeetingId.set(
      sid,

      dbDoc
    )

    return dbDoc
  }

  return null
}

export function forgetInterviewCacheEntry(
  meetingIdBot: string
) {
  docsByMeetingId.delete(
    meetingIdBot.trim()
  )
}
