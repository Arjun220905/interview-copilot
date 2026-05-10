import { memo } from 'react'

interface TranscriptMessageProps {
  speaker: string
  text: string
  timestamp?: string
  isInterviewer?: boolean
  isLive?: boolean
}

function TranscriptMessage({ speaker, text, timestamp, isInterviewer, isLive }: TranscriptMessageProps) {
  const speakerColor = isInterviewer ? 'text-cyan-400' : 'text-purple-400'
  const borderColor = isLive
    ? (isInterviewer ? 'border-cyan-400/50' : 'border-purple-400/50')
    : (isInterviewer ? 'border-cyan-500/20' : 'border-purple-500/20')
  const bgColor = isInterviewer ? 'bg-cyan-500/5' : 'bg-purple-500/5'

  return (
    <div className={`group rounded-xl border ${borderColor} ${bgColor} p-4 transition-all hover:border-opacity-40 animate-slideIn`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLive ? 'animate-pulse' : ''} ${isInterviewer ? 'bg-cyan-400' : 'bg-purple-400'}`} />
          <p className={`text-sm font-semibold ${speakerColor}`}>
            {speaker}
          </p>
          {isLive && (
            <span className="text-xs text-white/40 italic">typing...</span>
          )}
        </div>
        {timestamp && (
          <span className="text-xs text-white/40 opacity-0 group-hover:opacity-100 transition-opacity">
            {timestamp}
          </span>
        )}
      </div>
      <p className="text-white/90 leading-relaxed pl-4">
        {text}
      </p>
    </div>
  )
}

export default memo(TranscriptMessage)
