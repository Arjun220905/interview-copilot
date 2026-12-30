import { apiFetch } from '../services/auth.service'
import { useEffect, useState, useCallback } from 'react'

import TranscriptPanel from '../components/dashboard/TranscriptPanel'
import CopilotPanel from '../components/dashboard/CopilotPanel'
import AnalyticsCards from '../components/dashboard/AnalyticsCards'
import ConfidenceMeter from '../components/dashboard/ConfidenceMeter'
import ResumeUpload from '../components/dashboard/ResumeUpload'
import AIInterviewerPanel from '../components/dashboard/AIInterviewerPanel'
import Navbar from '../components/shared/Navbar'
import SocketStatus from '../components/shared/SocketStatus'

import { socket } from '../services/socket'

import type { TranscriptMessage } from '../types/transcript'
import type { CopilotSuggestion } from '../types/copilot'
import type { SpeechAnalysisEvent, SessionAnalytics } from '../types/speech-analysis'
import type { ConfidenceUpdate } from '../types/confidence'
import type { AIQuestionEvent, GeneratedQuestion } from '../types/resume'

export default function SessionPage() {
  const [messages, setMessages] = useState<TranscriptMessage[]>([])
  const [suggestion, setSuggestion] = useState<CopilotSuggestion | null>(null)
  const [sessionAnalytics, setSessionAnalytics] = useState<SessionAnalytics | null>(null)
  const [confidenceData, setConfidenceData] = useState<ConfidenceUpdate | null>(null)
  const [aiQuestion, setAiQuestion] = useState<AIQuestionEvent | null>(null)
  const [resumeUploaded, setResumeUploaded] = useState(false)

  const handleTranscript = useCallback((data: TranscriptMessage) => {
    console.log('📝 Transcript received:', data)

    setMessages((prev) => {
      // If captionId is present, upsert by captionId (live subtitle update)
      if (data.captionId != null) {
        const existingIndex = prev.findIndex(
          (msg) => msg.captionId === data.captionId
        )

        if (existingIndex !== -1) {
          // Update the existing partial caption in-place, keep isLive: true
          const updated = [...prev]
          updated[existingIndex] = {
            ...updated[existingIndex],
            text: data.text,
            version: data.version,
            isLive: true
          }
          return updated
        }
      }

      // New caption arriving — mark previous live caption as finalized
      const withPrevFinalized = prev.map((msg) =>
        msg.isLive ? { ...msg, isLive: false } : msg
      )

      return [
        ...withPrevFinalized,
        {
          ...data,
          isLive: data.captionId != null,
          id: `${data.captionId ?? Date.now()}-${Math.random()}`,
          timestamp:
            data.timestamp
              ? new Date(data.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
              : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    })
  }, [])

  const handleSuggestion = useCallback((data: CopilotSuggestion) => {
    console.log('💡 AI Suggestion received:', data)
    setSuggestion(data)
  }, [])

  const handleSpeechAnalysis = useCallback((data: SpeechAnalysisEvent) => {
    console.log('🎯 Speech analysis received:', data)
    setSessionAnalytics(data.session)
  }, [])

  const handleConfidenceUpdate = useCallback((data: ConfidenceUpdate) => {
    console.log('💪 Confidence update received:', data)
    setConfidenceData(data)
  }, [])

  const handleAIQuestion = useCallback((data: AIQuestionEvent) => {
    console.log('🧠 AI Question received:', data)
    setAiQuestion(data)
  }, [])

  const handleResumeUpload = useCallback(() => {
    setResumeUploaded(true)
  }, [])

  const handleRequestNextQuestion = useCallback(async (index: number, questions: GeneratedQuestion[]) => {
    try {
      await apiFetch('resume/next-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ index, questions }),
      })
    } catch (err) {
      console.error('Failed to request next question:', err)
    }
  }, [])

  useEffect(() => {
    /*
    ====================================
    SOCKET CONNECTION LIFECYCLE
    ====================================
    */

    const handleConnect = () => {
      console.log('✅ Socket Connected')
    }

    const handleDisconnect = () => {
      console.log('❌ Socket Disconnected')
    }

    const handleConnectError = (error: Error) => {
      console.error('🔴 Socket Connection Error:', error)
    }

    // Connect socket if not already connected
    if (!socket.connected) {
      socket.connect()
    }

    // Connection lifecycle events
    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)

    /*
    ====================================
    LIVE TRANSCRIPT
    ====================================
    */

    socket.on('transcript', handleTranscript)

    /*
    ====================================
    AI SUGGESTIONS
    ====================================
    */

    socket.on('copilot-suggestion', handleSuggestion)

    /*
    ====================================
    SPEECH ANALYSIS
    ====================================
    */

    socket.on('speech-analysis', handleSpeechAnalysis)

    /*
    ====================================
    CONFIDENCE ANALYSIS
    ====================================
    */

    socket.on('confidence-update', handleConfidenceUpdate)

    /*
    ====================================
    AI INTERVIEWER QUESTIONS
    ====================================
    */

    socket.on('ai-question', handleAIQuestion)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('transcript', handleTranscript)
      socket.off('copilot-suggestion', handleSuggestion)
      socket.off('speech-analysis', handleSpeechAnalysis)
      socket.off('confidence-update', handleConfidenceUpdate)
      socket.off('ai-question', handleAIQuestion)
    }
  }, [handleTranscript, handleSuggestion, handleSpeechAnalysis, handleConfidenceUpdate, handleAIQuestion])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Live session</h1>
          <SocketStatus />
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <TranscriptPanel messages={messages} />
          <div className="space-y-6">
            <CopilotPanel suggestion={suggestion} />
            <ConfidenceMeter data={confidenceData} />
            <AnalyticsCards analytics={sessionAnalytics} />
          </div>
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <ResumeUpload onUploadComplete={handleResumeUpload} />
          <AIInterviewerPanel event={aiQuestion} onRequestNext={handleRequestNextQuestion} />
        </div>
        {resumeUploaded && <p role="status" className="mt-3 text-sm text-muted">Resume read. Questions based on it will appear during the session.</p>}
      </main>
    </div>
  )
}
