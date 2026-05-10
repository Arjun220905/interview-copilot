import { memo } from 'react'
import { Sparkles } from 'lucide-react'
import type { CopilotSuggestion } from '../../types/copilot'
import AISuggestionCard from './AISuggestionCard'

interface Props {
  suggestion: CopilotSuggestion | null
}

function CopilotPanel({ suggestion }: Props) {
  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl h-[600px]">
      <div className="flex items-center justify-between p-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-indigo-400" />
          </div>
          <h2 className="text-xl font-semibold">
            AI Copilot
          </h2>
        </div>

        <div className="rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-300">
          Live AI
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {suggestion ? (
          <div className="space-y-4">
            <AISuggestionCard text={suggestion.text} />
            
            <div className="mt-6 p-4 rounded-lg bg-white/5 border border-white/5">
              <h3 className="text-sm font-semibold text-white/70 mb-2">Quick Tips</h3>
              <ul className="space-y-2 text-xs text-white/60">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-400 mt-0.5">•</span>
                  <span>Take a moment to think before responding</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-400 mt-0.5">•</span>
                  <span>Use the STAR method for behavioral questions</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-400 mt-0.5">•</span>
                  <span>Ask clarifying questions if needed</span>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 flex items-center justify-center mb-4">
              <Sparkles className="w-10 h-10 text-indigo-400/50" />
            </div>
            <p className="text-white/60 text-sm font-medium mb-2">
              AI is listening...
            </p>
            <p className="text-white/40 text-xs max-w-xs">
              Real-time suggestions will appear here based on the conversation
            </p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-white/10 bg-black/20">
        <div className="flex items-center gap-2 text-xs text-white/50">
          <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
          <span>Powered by AI</span>
        </div>
      </div>
    </div>
  )
}

export default memo(CopilotPanel)