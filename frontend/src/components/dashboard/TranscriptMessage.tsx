import { memo } from 'react'

interface TranscriptMessageProps {
  speaker: string
  text: string
  timestamp?: string
  isInterviewer?: boolean
  isLive?: boolean
}

function TranscriptMessage({ speaker, text, timestamp, isInterviewer, isLive }: TranscriptMessageProps) {
  return (
    <div className="grid animate-slideIn gap-x-4 gap-y-1 py-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
      <p className="flex gap-2 text-sm sm:block">
        <span className="block truncate font-semibold">{speaker}</span>
        {timestamp && <span className="block text-muted">{timestamp}</span>}
      </p>
      <p className={`leading-relaxed ${isInterviewer ? 'text-muted' : ''}`}>
        {text}
        {isLive && <span className="ml-1 inline-block h-4 w-0.5 animate-pulse bg-accent align-text-bottom" aria-label="still speaking" />}
      </p>
    </div>
  )
}

export default memo(TranscriptMessage)
