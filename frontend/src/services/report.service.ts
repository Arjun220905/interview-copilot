import axios from 'axios'

import type { InterviewReplayPayload } from '../types/replay-analytics'

const API = 'http://localhost:5000/api'

export interface ReportData {
  _id: string
  interviewId: string
  communicationScore: number
  confidenceScore: number
  technicalScore: number
  strengths: string[]
  weaknesses: string[]
  improvementSuggestions: string[]
  hiringRecommendation: string
  createdAt: string
}

export interface Interview {
  _id: string
  userId: string
  title?: string
  meetingId?: string
  createdAt: string
  status?: string
  // Analytics fields persisted during session
  transcripts?: Array<{
    speaker: string
    text: string
    timestamp: string
    grammarScore: number | null
    clarityScore: number | null
    confidenceScore: number | null
    fillerCount: number
    fillerWords: string[]
  }>
  suggestions?: Array<{
    text: string
    timestamp: string
    category?: string
  }>
  confidenceSummary?: {
    averageConfidence: number
    peakConfidence: number
    lowestConfidence: number
    averageNervousness: number
    dominantTone: string
    history: Array<{ score: number; timestamp: number }>
  } | null
  report?: ReportData | null
  resumeMetadata?: {
    fileName: string
    detectedSkills: string[]
    detectedFrameworks: string[]
    detectedTechnologies: string[]
    experienceLevel: string
  } | null
}

export async function getInterviews(): Promise<Interview[]> {
  const response = await axios.get(`${API}/interviews`)
  return response.data
}

export async function getInterview(
  id: string
): Promise<InterviewReplayPayload> {
  const response = await axios.get(
    `${API}/interviews/${id}`
  )
  return response.data
}

export async function generateReport(interviewId: string): Promise<ReportData> {
  const response = await axios.post(`${API}/report/${interviewId}`)
  return response.data
}
