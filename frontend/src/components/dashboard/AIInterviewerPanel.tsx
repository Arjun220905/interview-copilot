import { memo, useState, useCallback } from 'react'
import { BrainCircuit, ChevronRight, ChevronLeft, Lightbulb } from 'lucide-react'
import type { AIQuestionEvent, GeneratedQuestion } from '../../types/resume'

interface Props {
  event: AIQuestionEvent | null
  onRequestNext: (index: number, questions: GeneratedQuestion[]) => void
}

const CATEGORY_BADGE: Record<string, string> = {
  technical:      'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  behavioral:     'border-purple-500/30 bg-purple-500/10 text-purple-300',
  'system-design':'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  project:        'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
}

const DIFFICULTY_DOT: Record<string, string> = {
  easy:   'bg-emerald-400',
  medium: 'bg-amber-400',
  hard:   'bg-red-400',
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
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl h-[600px]">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 flex items-center justify-center">
            <BrainCircuit className="w-5 h-5 text-cyan-400" />
          </div>
          <h2 className="text-xl font-semibold">AI Interviewer</h2>
        </div>
        <div className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
          Resume-Aware
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {!event || dismissed ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 flex items-center justify-center">
              <BrainCircuit className="w-10 h-10 text-cyan-400/50" />
            </div>
            <div>
              <p className="text-white/60 text-sm font-medium mb-1">Upload your resume to begin</p>
              <p className="text-white/30 text-xs max-w-xs">
                The AI Interviewer will ask personalised questions based on your skills and experience.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Progress */}
            <div className="flex items-center justify-between text-xs text-white/40">
              <span>Question {event.index + 1} of {event.total}</span>
              <div className="flex gap-1">
                {event.allQuestions.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1 w-5 rounded-full transition-all ${
                      i === event.index ? 'bg-cyan-400' : i < event.index ? 'bg-white/30' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Question card */}
            <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-indigo-500/5 p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${CATEGORY_BADGE[event.question.category] ?? CATEGORY_BADGE.technical}`}>
                  {event.question.category}
                </span>
                <div className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${DIFFICULTY_DOT[event.question.difficulty]}`} />
                  <span className="text-[11px] text-white/40">{event.question.difficulty}</span>
                </div>
                <span className="ml-auto text-[11px] text-white/30">{event.question.skill}</span>
              </div>

              <p className="text-base font-medium text-white leading-relaxed">
                {event.question.question}
              </p>
            </div>

            {/* Tips */}
            <div className="rounded-lg border border-white/8 bg-white/3 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-medium text-white/50">Answer tip</span>
              </div>
              <p className="text-xs text-white/50 leading-relaxed">
                {event.question.category === 'behavioral'
                  ? 'Use the STAR method: Situation, Task, Action, Result. Keep it under 2 minutes.'
                  : event.question.category === 'system-design'
                  ? 'Start with requirements, then high-level design, then dive into components. Ask clarifying questions.'
                  : 'Be specific. Mention trade-offs, real examples from your experience, and edge cases you considered.'}
              </p>
            </div>

            {/* All questions list */}
            <div>
              <p className="text-xs text-white/30 mb-2">All questions</p>
              <ul className="space-y-1.5">
                {event.allQuestions.map((q, i) => (
                  <li
                    key={i}
                    onClick={() => { setDismissed(false); onRequestNext(i, event.allQuestions) }}
                    className={`flex items-start gap-2 rounded-lg px-3 py-2 cursor-pointer transition-colors text-xs ${
                      i === event.index
                        ? 'bg-cyan-500/10 border border-cyan-500/20 text-white/80'
                        : 'text-white/40 hover:bg-white/5'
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
        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-3">
          <button
            onClick={handlePrev}
            disabled={event.index === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/10 text-xs text-white/60 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>

          <div className="flex items-center gap-1.5 text-xs text-white/30">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            AI Interviewer active
          </div>

          <button
            onClick={handleNext}
            disabled={event.index >= event.total - 1}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-xs text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export default memo(AIInterviewerPanel)
