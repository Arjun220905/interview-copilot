import { useEffect, useRef, memo } from 'react'
import type { TranscriptMessage as TranscriptMessageType } from '../../types/transcript'
import TranscriptMessage from './TranscriptMessage'

interface Props {
  messages: TranscriptMessageType[]
}

function TranscriptPanel({ messages }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const isUserScrollingRef = useRef(false)
  const scrollTimeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!isUserScrollingRef.current && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      })
    }
  }, [messages])

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
      
      isUserScrollingRef.current = !isAtBottom

      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }

      scrollTimeoutRef.current = setTimeout(() => {
        isUserScrollingRef.current = false
      }, 1000)
    }
  }

  const formatTimestamp = (index: number) => {
    const now = new Date()
    now.setSeconds(now.getSeconds() - (messages.length - index) * 5)
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl h-[600px]">
      <div className="flex items-center justify-between p-6 border-b border-white/10">
        <h2 className="text-xl font-semibold">
          Live Transcript
        </h2>

        <div className="flex items-center gap-2">
          <div className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="text-sm text-white/60">
            Live
          </span>
        </div>
      </div>

      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-3 scroll-smooth"
        style={{ scrollBehavior: 'smooth' }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-white/60 text-sm">
              Waiting for transcript...
            </p>
            <p className="text-white/40 text-xs mt-2">
              Messages will appear here in real-time
            </p>
          </div>
        ) : (
          messages.map((message, index) => (
            <TranscriptMessage
              key={message.id || index}
              speaker={message.speaker}
              text={message.text}
              timestamp={message.timestamp || formatTimestamp(index)}
              isInterviewer={message.speaker.toLowerCase().includes('interviewer')}
              isLive={message.isLive}
            />
          ))
        )}
      </div>

      {messages.length > 0 && (
        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center justify-between text-xs text-white/50">
            <span>{messages.length} messages</span>
            <span>Auto-scrolling enabled</span>
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(TranscriptPanel)