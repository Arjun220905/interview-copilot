import type { TranscriptManager } from './services/transcript.service.js'

let instance: TranscriptManager | null = null

export function setTranscriptManager(
  tm: TranscriptManager
) {
  instance = tm
}

export function getTranscriptManager(): TranscriptManager | null {
  return instance
}
