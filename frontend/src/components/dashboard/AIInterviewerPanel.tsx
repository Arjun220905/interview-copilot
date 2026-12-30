import { memo, useState, useCallback } from 'react'
import { ChevronRight, ChevronLeft, Lightbulb } from 'lucide-react'
import type { AIQuestionEvent, GeneratedQuestion } from '../../types/resume'

interface Props {
  event: AIQuestionEvent | null
  onRequestNext: (index: number, questions: GeneratedQuestion[]) => void
}

const CATEGORY_BADGE: Record<string, string> = {
  technical:      'border-accent bg-accent-soft text-accent',
  behavioral:     'border-accent bg-accent-soft text-accent',
  'system-design':'border-accent bg-accent-soft text-accent',
  project:        'border-accent bg-accent-soft text-accent',
}

const DIFFICULTY_DOT: Record<string, string> = {
  easy:   'bg-accent',
  medium: 'bg-warn',
  hard:   'bg-bad',
}

function AIInterviewerPanel({ event, onRequestNext }: Props) {
  const [dismissed, setDismissed] = useState(false)

  const handleNext = useCallback(() => {
    if (!event) return
    const nextIndex = event.index + 1
    if (nextIndex < event.total) {
      setDismissed(false)
      onRequestNext(nextIndex, event.allQuestions)
    }
  }, [event, onRequestNext])

  const handlePrev = useCallback(() => {
    if (!event) return
    const prevIndex = event.index - 1
    if (prevIndex >= 0) {
      setDismissed(false)
      onRequestNext(prevIndex, event.allQuestions)
    }
  }, [event, onRequestNext])

  return (
    <div className="flex flex-col max-h-[600px] rounded-lg bg-surface">
      <h2 className="px-5 pt-5 text-lg font-semibold">Practice questions</h2>

      <div className="flex-1 overflow-y-auto p-5">
        {!event || dismissed ? (
          <p className="text-muted">Add your resume and questions based on your own projects appear here.</p>
        ) : (
          <div className="space-y-5">
            {/* Progress */}
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Question {event.index + 1} of {event.total}</span>
              <div className="flex gap-1">
                {event.allQuestions.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1 w-5 rounded-full transition-all ${
                      i === event.index ? 'bg-accent' : i < event.index ? 'bg-wash' : 'bg-wash'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Question card */}
            <div className="rounded-lg border border-accent bg-surface p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${CATEGORY_BADGE[event.question.category] ?? CATEGORY_BADGE.technical}`}>
                  {event.question.category}
                </span>
                <div className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${DIFFICULTY_DOT[event.question.difficulty]}`} />
                  <span className="text-xs text-muted">{event.question.difficulty}</span>
                </div>
                <span className="ml-auto text-xs text-muted">{event.question.skill}</span>
              </div>

              <p className="text-base font-medium text-ink leading-relaxed">
                {event.question.question}
              </p>
            </div>

            {/* Tips */}
            <div className="rounded-lg border border-line bg-wash p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-3.5 h-3.5 text-warn" />
                <span className="text-xs font-medium text-muted">Answer tip</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {event.question.category === 'behavioral'
                  ? 'Use the STAR method: Situation, Task, Action, Result. Keep it under 2 minutes.'
                  : event.question.category === 'system-design'
                  ? 'Start with requirements, then high-level design, then dive into components. Ask clarifying questions.'
                  : 'Be specific. Mention trade-offs, real examples from your experience, and edge cases you considered.'}
              </p>
            </div>

            {/* All questions list */}
            <div>
              <p className="text-xs text-muted mb-2">All questions</p>
              <ul className="space-y-1.5">
                {event.allQuestions.map((q, i) => (
                  <li
                    key={i}
                    onClick={() => { setDismissed(false); onRequestNext(i, event.allQuestions) }}
                    className={`flex items-start gap-2 rounded-lg px-3 py-2 cursor-pointer transition-colors text-xs ${
                      i === event.index
                        ? 'bg-accent-soft border border-accent text-ink'
                        : 'text-muted hover:bg-wash'
                    }`}
                  >
                    <span className="shrink-0 mt-0.5 font-mono">{i + 1}.</span>
                    <span className="line-clamp-2">{q.question}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Footer nav */}
      {event && !dismissed && (
        <div className="p-4 border-t border-line flex items-center justify-between gap-3">
          <button
            onClick={handlePrev}
            disabled={event.index === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line text-xs text-muted hover:bg-wash disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>

          <div className="flex items-center gap-1.5 text-xs text-muted">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            Asking questions
          </div>

          <button
            onClick={handleNext}
            disabled={event.index >= event.total - 1}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent-soft border border-accent text-xs text-accent hover:bg-accent-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export default memo(AIInterviewerPanel)
