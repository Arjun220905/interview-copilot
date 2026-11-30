import { apiFetch } from '../../services/auth.service'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Video, AlertCircle } from 'lucide-react'
import Modal from './Modal'
import { validateGoogleMeetUrl } from '../../utils/validation'

interface StartInterviewModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function StartInterviewModal({ isOpen, onClose }: StartInterviewModalProps) {
  const navigate = useNavigate()
  const [meetingUrl, setMeetingUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validation
    if (!meetingUrl.trim()) {
      setError('Please enter a Google Meet URL')
      return
    }

    if (!validateGoogleMeetUrl(meetingUrl.trim())) {
      setError('Invalid Google Meet URL. Please use format: https://meet.google.com/xxx-xxxx-xxx')
      return
    }

    try {
      setLoading(true)

      // Call backend API
      const response = await apiFetch('start-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meetingUrl: meetingUrl.trim(),
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to start session')
      }

      // Success - redirect to session page
      navigate('/session')
    } catch (error) {
      console.error('Failed to start session:', error)
      setError(error instanceof Error && error.message || 'Failed to start interview session. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setMeetingUrl('')
      setError(null)
      onClose()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Start Interview Session">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
            <Video className="w-8 h-8 text-indigo-400" />
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-white/60 text-center">
          Enter your Google Meet URL to start an AI-assisted interview session with real-time transcription and suggestions.
        </p>

        {/* Input */}
        <div>
          <label className="block text-sm font-medium mb-2 text-white/80">
            Google Meet URL
          </label>
          <input
            type="text"
            placeholder="https://meet.google.com/abc-defg-hij"
            value={meetingUrl}
            onChange={(e) => {
              setMeetingUrl(e.target.value)
              setError(null)
            }}
            disabled={loading}
            className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Starting...
              </>
            ) : (
              'Start Interview'
            )}
          </button>
        </div>

        {/* Help Text */}
        <p className="text-xs text-white/40 text-center pt-2">
          Make sure you have joined the Google Meet before starting the session.
        </p>
      </form>
    </Modal>
  )
}
