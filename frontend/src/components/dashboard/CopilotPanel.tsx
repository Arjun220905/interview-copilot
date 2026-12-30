import { memo } from 'react'
import type { CopilotSuggestion } from '../../types/copilot'

interface Props {
  suggestion: CopilotSuggestion | null
}

function CopilotPanel({ suggestion }: Props) {
  return (
    <section aria-live="polite" className="rounded-lg bg-accent-soft p-5">
      <h2 className="text-lg font-semibold text-accent-strong">Suggestion</h2>
      {suggestion ? (
        <p key={suggestion.text} className="mt-2 animate-slideIn text-lg leading-relaxed">{suggestion.text}</p>
      ) : (
        <p className="mt-2 text-accent-strong">
          Listening. A suggestion appears here when a question needs a more structured answer.
        </p>
      )}
    </section>
  )
}

export default memo(CopilotPanel)
