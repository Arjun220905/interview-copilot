export interface ResumeMetadata {
  fileName: string
  uploadedAt: string
  detectedSkills: string[]
  detectedFrameworks: string[]
  detectedTechnologies: string[]
  projects: string[]
  experienceLevel: 'junior' | 'mid' | 'senior'
  rawTextLength: number
}

export interface GeneratedQuestion {
  question: string
  category: 'technical' | 'behavioral' | 'project' | 'system-design'
  skill: string
  difficulty: 'easy' | 'medium' | 'hard'
}

export interface ResumeUploadResponse {
  success: boolean
  metadata: ResumeMetadata
  questions: GeneratedQuestion[]
  message: string
}

export interface AIQuestionEvent {
  question: GeneratedQuestion
  index: number
  total: number
  allQuestions: GeneratedQuestion[]
}
