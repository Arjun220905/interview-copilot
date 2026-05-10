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
import type { AIQuestionEvent, ResumeMetadata, GeneratedQuestion } from '../types/resume'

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

  const handleResumeUpload = useCallback((_metadata: ResumeMetadata, _questions: GeneratedQuestion[]) => {
    setResumeUploaded(true)
  }, [])

  const handleRequestNextQuestion = useCallback(async (index: number, questions: GeneratedQuestion[]) => {
    try {
      await fetch('http://localhost:5000/api/resume/next-question', {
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
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      
      <div className="p-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold">
                Live Interview Session
              </h1>

              <p className="mt-2 text-white/60">
                Real-time AI interview assistance
                powered by MeetStream
              </p>
            </div>

            <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
              Session Active
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <TranscriptPanel messages={messages} />

            <CopilotPanel suggestion={suggestion} />
          </div>

          {/* Resume upload + AI Interviewer — side by side on large screens */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <ResumeUpload onUploadComplete={handleResumeUpload} />
            <AIInterviewerPanel event={aiQuestion} onRequestNext={handleRequestNextQuestion} />
          </div>

          {resumeUploaded && (
            <div className="mt-3 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-4 py-2 text-xs text-cyan-300">
              ✓ Resume analysed — AI Interviewer will ask questions as the session progresses
            </div>
          )}

          <div className="mt-6">
            <AnalyticsCards analytics={sessionAnalytics} />
          </div>

          <div className="mt-6">
            <ConfidenceMeter data={confidenceData} />
          </div>
        </div>
      </div>

      {/* Socket Connection Status */}
      <SocketStatus />
    </div>
  )
}