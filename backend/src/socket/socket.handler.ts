import { Server } from 'socket.io'

import { transcriptChunks } from '../services/meeting.service.js'

import { generateSuggestion } from '../services/ai.service.js'

export function initializeSocket(io: Server) {
  io.on('connection', (socket) => {
    console.log('Client connected')

    let index = 0

    const interval = setInterval(async () => {
      if (index < transcriptChunks.length) {
        const transcript = transcriptChunks[index]

        socket.emit('transcript', transcript)

        const suggestion =
          await generateSuggestion(
            transcript.text
          )

        socket.emit('copilot-suggestion', {
          text: suggestion,
        })

        index++
      } else {
        clearInterval(interval)
      }
    }, 3000)

    socket.on('disconnect', () => {
      console.log('Client disconnected')

      clearInterval(interval)
    })
  })
}