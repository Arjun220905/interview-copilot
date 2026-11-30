import { callbackURL } from '../middleware/auth.js'
import axios from 'axios'

/** Optional dev mock data for `socket.handler` smoke tests */
export const transcriptChunks: {
  text: string
  speaker?: string
}[] = []

export async function createMeetingBot(
  meetingUrl: string
) {
  // MeetStream is a cloud service — it cannot reach localhost.
  // PUBLIC_WEBHOOK_URL must be a publicly accessible HTTPS URL (e.g. ngrok tunnel).
  const publicWebhookUrl = process.env.PUBLIC_WEBHOOK_URL

  if (!publicWebhookUrl) {
    console.error('❌ PUBLIC_WEBHOOK_URL is not set. MeetStream cannot deliver webhook events to localhost.')
    throw new Error('PUBLIC_WEBHOOK_URL environment variable is required')
  }

  const webhookUrl = callbackURL()

  try {
    const response = await axios.post(
      'https://api.meetstream.ai/api/v1/bots/create_bot',
      {
        meeting_link: meetingUrl,

        bot_name: 'Interview Copilot AI',

        video_required: false,
        callback_url: webhookUrl,
        live_transcription_required: {
          webhook_url: webhookUrl,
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

    return response.data
  } catch (error: any) {
    console.log(
      'MEETSTREAM ERROR:',
      error.response?.status ?? error.name
    )

    throw error
  }
}