export interface TranscriptMessage {
  captionId?: number | null
  version?: number | null
  speaker: string
  text: string
  timestamp?: string
  id?: string
  isLive?: boolean
}