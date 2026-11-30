import express, { type RequestHandler } from 'express'
import { createMeetingBot } from '../services/meeting.service.js'

import {
  createInterviewDocumentForLiveBot,
  extractBotIdFromMeetStreamPayload,
} from '../services/live-interview-session.service.js'

import { getTranscriptManager } from '../transcript-manager.registry.js'

const router = express.Router()

export const startSession: RequestHandler = async (req, res) => {
  try {
    const { meetingUrl } = req.body

    const data = await createMeetingBot(meetingUrl)
    const botId = extractBotIdFromMeetStreamPayload(data)

    if (!botId) {
      console.error(
        '❌ MeetStream create_bot response missing bot_id — Mongo interview not created',
      )
      return res
        .status(502)
        .json({
          error:
            'MeetStream did not return a bot ID; cannot start a persisted interview',
        })
    }

    try {
      const interviewDoc =
        await createInterviewDocumentForLiveBot(
          {
            meetingIdBot: botId,
            userId: res.locals.userId,

            meetingUrl:

                typeof meetingUrl ===
                  'string' ?
                  meetingUrl
                : null,
          },
        )

      getTranscriptManager()?.bindInterviewForBot(
        botId,

        interviewDoc,
      )

      res.json({
        bot_id: botId,

        interviewId:
          String(interviewDoc._id),
      })
    } catch (persistErr) {
      console.error(
        '❌ Failed to create MongoDB interview for bot',
        persistErr,
      )

      res
        .status(500)
        .json({
          error:
            'Bot was created but interview could not be saved. Check MongoDB.',
        })
    }
  } catch (error: any) {
    console.error('MeetStream session creation failed', error.response?.status ?? error.name)

    res.status(500).json({
      error: 'Failed to create bot',
    })
  }
}

router.post('/start-session', startSession)

export default router