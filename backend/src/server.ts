import mongoose from 'mongoose'
import dotenv from 'dotenv'
dotenv.config()

import reportRoutes from './routes/report.routes.js'
import interviewRoutes from './routes/interview.routes.js'
import Interview from './models/interview.model.js'
import authRoutes from './routes/auth.routes.js'
import express from 'express'
import cors from 'cors'
import http from 'http'
import { Server } from 'socket.io'

import sessionRoutes from './routes/session.routes.js'
import { createResumeRouter } from './routes/resume.routes.js'
import { generateSuggestion } from './services/ai.service.js'
import { TranscriptManager } from './services/transcript.service.js'
import {
  createInterviewDocumentForLiveBot,
  extractBotIdFromMeetStreamPayload,
  resolveInterviewDocumentForWebhook,
} from './services/live-interview-session.service.js'
import {
  getTranscriptManager,
  setTranscriptManager,
} from './transcript-manager.registry.js'

const app = express()

let transcriptManager: TranscriptManager | null = null

const processedCaptions = new Map<string, { version: number; text: string }>()
/*
========================================
MIDDLEWARE
========================================
*/

app.use(cors())

app.use(express.json())

app.use(
  '/api/report',
  reportRoutes
)

/*
========================================
ROUTES
========================================
*/

app.use(
  '/api/auth',
  authRoutes
)

app.use(
  '/api/interviews',
  interviewRoutes
)
const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

/*
========================================
API ROUTES
========================================
*/

app.use('/api', sessionRoutes)

// Resume routes registered after io is created (needs io for ai-question emit)
// Registered below after io initialisation — see after io setup

/*
========================================
HEALTH CHECK
========================================
*/

app.get('/', (_, res) => {
  res.json({
    status: 'ok',
    message: 'Interview Copilot Backend Running',
  })
})

/*
========================================
SOCKET.IO CONNECTION TEST
========================================
*/

app.get('/socket-test', (_, res) => {
  const connectedClients = io.engine.clientsCount
  res.json({
    status: 'ok',
    message: 'Socket.IO is running',
    connectedClients,
    socketPath: '/socket.io/',
    cors: {
      origin: 'http://localhost:5173',
      methods: ['GET', 'POST']
    }
  })
})

/*
========================================
TRANSCRIPT STATS ENDPOINT
========================================
*/

app.get('/transcript-stats', (_, res) => {
  if (!transcriptManager) {
    return res.status(503).json({
      error: 'TranscriptManager not initialized'
    })
  }

  const stats = transcriptManager.getStats()
  res.json({
    status: 'ok',
    ...stats,
  })
})

/*
========================================
TEST BOT ROUTE
========================================
*/

app.get('/test-bot', async (_, res) => {
  try {
    const response = await fetch(
      'http://localhost:5000/api/start-session',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meetingUrl:
            'https://meet.google.com/mju-ovpf-tmh',
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      return res
        .status(response.status)
        .json(data)
    }

    const botKey =
      extractBotIdFromMeetStreamPayload(
        data
      ) ?? 'meeting-session'

    const doc =
      await createInterviewDocumentForLiveBot({
        meetingIdBot: botKey,

        meetingUrl: null,
      })

    getTranscriptManager()?.bindInterviewForBot(
      botKey,

      doc,
    )

    res.json(data)
  } catch (error) {
    console.log(error)

    res.status(500).json({
      error: 'Failed to create bot session',
    })
  }
})

/*
========================================
MEETSTREAM WEBHOOK
========================================
*/

app.post('/webhook', async (req, res) => {
  try {
    const rawBody =
      req.body as Record<string, unknown>

    const botId =
      extractBotIdFromMeetStreamPayload(
        rawBody
      )

    const webhookEvent =
      rawBody.event

    /*
    ========================================
    MEETSTREAM BOT LIFECYCLE (no caption payload)
    ========================================
    */

    if (
      typeof webhookEvent ===
        'string' &&

      webhookEvent ===
        'bot.stopped' &&

      botId
    ) {
      transcriptManager?.forceFinalizePendingForBot(
        botId,
      )

      await Interview.findOneAndUpdate(
        {
          meetingId: botId,
        },

        {
          $set: {
            status: 'completed',
          },
        },

        {
          new: false,
        },
      ).catch((e: Error) => {
        console.error(
          'Failed to mark interview completed:',
          e,
        )
      })

      console.log(
        `🛑 MeetStream bot.stopped for ${botId} — flushed transcript debounce`,
      )

      return res.sendStatus(
        200,
      )
    }

    /*
    ========================================
    CAPTION PAYLOAD — MeetStream live transcription
    ========================================
    */

    const cap =
      rawBody.caption as
        | {
            text?:

                string

            speakerName?: string

            captionId?:

                number | null

            version?: number | null
          }

        | undefined

    const transcriptText =
      typeof cap?.text === 'string' ?
        cap.text
      : typeof rawBody.transcript === 'string' ?
        rawBody.transcript
      : ''

    const speakerName =
      cap?.speakerName || 'Speaker'

    const captionId =
      cap?.captionId ?? null

    const version =
      cap?.version ?? null

    /*
    ========================================
    DEDUPE — keyed by MeetStream bot + caption id
    
    ========================================
    */

    const captionDedupNs =
      botId ?? '_no_bot'

    if (
      captionId !==
        null &&
      captionId !==
        undefined
    ) {
      const dedupKey = `${captionDedupNs}:${String(
        captionId,
      )}`

      const cached =
        processedCaptions.get(
          dedupKey,
        )

      if (
        cached
      ) {
        const incomingVersion =
          version ?? 0

        if (
          incomingVersion <=
            cached.version ||

          transcriptText ===
            cached.text
        ) {
          console.log(
            'Skipping duplicate caption',
          )

          return res.sendStatus(
            200,
          )
        }
      }

      processedCaptions.set(
        dedupKey,

        {
          version:
            version ?? 0,

          text:
            transcriptText,
        },
      )
    }

    if (
      !transcriptText ||
      !String(
        transcriptText,
      ).trim()
    ) {
      /*
      ======================================
      
      Lifecycle or empty payload.
      
      ======================================
      */

      return res.sendStatus(
        200,
      )
    }

    if (
      !transcriptManager
    ) {
      console.error(
        '❌ TranscriptManager not initialized',
      )

      return res.sendStatus(
        500,
      )
    }

    /*
    ========================================
    Bind persisted interview for this MeetStream bot
    ========================================
    */

    let mongoInterview =
      null as
        | Awaited<
            ReturnType<
              typeof resolveInterviewDocumentForWebhook
            >
          >
        | null

    if (
      botId
    ) {
      mongoInterview =
        await resolveInterviewDocumentForWebhook(
          botId,
        )

      if (
        mongoInterview
      ) {
        transcriptManager.bindInterviewForBot(
          botId,

          mongoInterview,
        )
      }

      /*
      ======================================
      
      Server restarts lose in-memory caches but Mongo still has docs.
      
      ======================================
      */
    }

    /*
    ========================================
    
    ========================================
    */

    const processed =
      transcriptManager.processCaption(
        botId,

        captionId,

        version,

        speakerName,

        transcriptText,
      )

    /*
    ========================================
    
    ========================================
    */

    if (
      !processed
    ) {
      return res.sendStatus(
        200,
      )
    }

    /*
    ========================================
    
    ========================================
    */

    const interviewRef =
      mongoInterview

    generateSuggestion(
      transcriptText,
    )
      .then(
        (
          suggestion:
            string,

        ) => {
          io.emit(
            'copilot-suggestion',
            {

              text:
                suggestion,
            },
          )

          type SaveInterview =
            {
              suggestions?:
                {

                  text:

                      string

                  timestamp?: Date
                }[]

              save: () =>
                Promise<unknown>
            }

          if (
            interviewRef
          ) {
            const mutable =
              interviewRef as SaveInterview

            if (
              !mutable.suggestions
            ) {
              mutable.suggestions =
                []
            }

            mutable.suggestions!.push({
              text:
                suggestion,

              timestamp:

                  new Date(),
            })

            mutable
              .save()
              .catch(
                (
                  error: Error,

                ) => {
                  console.error(
                    'Failed to save suggestion:',
                    error,
                  )
                },
              )
          }

          console.log(
            '💡 AI Suggestion:',

            suggestion,
          )
        },
      )

      .catch(
        (
          error: unknown,

        ) => {
          console.error(
            'Failed to generate suggestion:',

            error,
          )
        },
      )

    const stats =
      transcriptManager.getStats()

    console.log(
      '📊 Stats:',

      stats,
    )

    res.sendStatus(
      200,
    )
  } catch (error) {
    console.log(error)

    res.sendStatus(
      500,
    )
  }
})

/*
========================================
SOCKET CONNECTION
========================================
*/

io.on('connection', (socket) => {
  console.log('Frontend connected')

  socket.on('disconnect', () => {
    console.log('Frontend disconnected')
  })
})

/*
========================================
INITIALIZE TRANSCRIPT MANAGER
========================================
*/

transcriptManager =
  new TranscriptManager(io)

setTranscriptManager(
  transcriptManager,
)

/*
========================================
REGISTER RESUME ROUTES (needs io)
========================================
*/

app.use('/api/resume', createResumeRouter(io))

/*
========================================
START SERVER
========================================
*/

const PORT = process.env.PORT || 5000

mongoose
  .connect(
    process.env.MONGODB_URI as string
  )
  .then(() => {
    console.log(
      '✅ MongoDB Connected'
    )
  })
  .catch((error) => {
    console.log(error)
  })

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)

  // MeetStream requires a public HTTPS URL — localhost is not reachable from the internet.
  const publicWebhookUrl = process.env.PUBLIC_WEBHOOK_URL
  if (publicWebhookUrl) {
    console.log(`🌐 Webhook URL: ${publicWebhookUrl}/webhook`)
  } else {
    console.error('⚠️  PUBLIC_WEBHOOK_URL is not set — MeetStream webhook events will not be delivered. Run ngrok and set PUBLIC_WEBHOOK_URL in .env')
  }
})

/*
========================================
GRACEFUL SHUTDOWN
========================================
*/

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down gracefully...')
  
  // Force finalize all pending transcripts
  if (transcriptManager) {
    transcriptManager.forceFinalizePending()
    transcriptManager.cleanup()
  }
  
  // Close server
  server.close(() => {
    console.log('✅ Server closed')
    process.exit(0)
  })
})

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down gracefully...')
  
  // Force finalize all pending transcripts
  if (transcriptManager) {
    transcriptManager.forceFinalizePending()
    transcriptManager.cleanup()
  }
  
  // Close server
  server.close(() => {
    console.log('✅ Server closed')
    process.exit(0)
  })
})