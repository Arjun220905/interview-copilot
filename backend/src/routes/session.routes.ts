import express from 'express'
import axios from 'axios'

import {
  createInterviewDocumentForLiveBot,
  extractBotIdFromMeetStreamPayload,
} from '../services/live-interview-session.service.js'

import { getTranscriptManager } from '../transcript-manager.registry.js'

const router = express.Router()

router.post('/start-session', async (req, res) => {
  try {
    const { meetingUrl } = req.body

    // MeetStream is a cloud service — it cannot reach localhost.
    // PUBLIC_WEBHOOK_URL must be a publicly accessible HTTPS URL (e.g. ngrok tunnel).
    const publicWebhookUrl = process.env.PUBLIC_WEBHOOK_URL

    if (!publicWebhookUrl) {
      console.error('❌ PUBLIC_WEBHOOK_URL is not set. MeetStream cannot deliver webhook events to localhost.')
      return res.status(500).json({ error: 'PUBLIC_WEBHOOK_URL environment variable is required' })
    }

    const response = await axios.post(
      'https://api.meetstream.ai/api/v1/bots/create_bot',
      {
        meeting_link: meetingUrl,

        bot_name: 'Interview Copilot AI',

        video_required: false,

        live_transcription_required: {
          webhook_url: `${publicWebhookUrl}/webhook`,
        },

        recording_config: {
          transcript: {
            provider: {
              meeting_captions: {},
            },
          },
        },
      },
      {
        headers: {
          Authorization: `Token ${process.env.MEETSTREAM_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    )

    const botId =
      extractBotIdFromMeetStreamPayload(
        response.data
      )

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
        ...response.data,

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
    console.log(error.response?.data || error.message)

    res.status(500).json({
      error: 'Failed to create bot',
    })
  }
})

export default router