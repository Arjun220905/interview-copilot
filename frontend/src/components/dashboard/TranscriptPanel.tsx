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
    <div className="flex flex-col h-[34rem] rounded-lg bg-surface">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line">
        <h2 className="text-lg font-semibold">
          Transcript
        </h2>

        <div className="flex items-center gap-2">
          <div className="h-2 w-2 animate-pulse rounded-full bg-accent" />
          <span className="text-sm text-muted">
            Live
          </span>
        </div>
      </div>

      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-5 py-2 scroll-smooth"
        style={{ scrollBehavior: 'smooth' }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col justify-center h-full">
            <p className="text-muted text-sm">
              No captions yet
            </p>
            <p className="text-muted text-xs mt-2">
              Captions appear here as people speak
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
    </div>
  )
}

export default memo(TranscriptPanel)