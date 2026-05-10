import { memo } from 'react'
import { Sparkles } from 'lucide-react'

interface AISuggestionCardProps {
  text: string
  timestamp?: string
}

function AISuggestionCard({ text, timestamp }: AISuggestionCardProps) {
  return (
    <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 p-4 backdrop-blur-sm animate-slideIn">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="text-sm font-semibold text-indigo-300">AI Suggestion</span>
        </div>
        {timestamp && (
          <span className="text-xs text-white/40">
            {timestamp}
          </span>
        )}
      </div>
      <p className="text-white/90 leading-relaxed pl-10">
        {text}
      </p>
    </div>
  )
}

export default memo(AISuggestionCard)
