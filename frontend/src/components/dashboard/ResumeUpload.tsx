import { apiFetch } from '../../services/auth.service'
import { useState, useRef, useCallback, memo } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle, X, ChevronDown, ChevronUp } from 'lucide-react'
import type { ResumeMetadata, GeneratedQuestion, ResumeUploadResponse } from '../../types/resume'

interface Props {
  onUploadComplete: (metadata: ResumeMetadata, questions: GeneratedQuestion[]) => void
}

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: 'text-accent bg-accent-soft border-accent',
  medium: 'text-warn bg-warn-soft border-warn',
  hard: 'text-bad bg-bad-soft border-bad',
}

const CATEGORY_COLOR: Record<string, string> = {
  technical: 'text-accent',
  behavioral: 'text-accent',
  'system-design': 'text-accent',
  project: 'text-accent',
}

function ResumeUpload({ onUploadComplete }: Props) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ResumeUploadResponse | null>(null)
  const [showQuestions, setShowQuestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const processFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are supported.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File must be under 10 MB.')
      return
    }

    setError(null)
    setUploading(true)

    try {
      const buffer = await file.arrayBuffer()

      const response = await apiFetch('resume/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-file-name': encodeURIComponent(file.name),
        },
        body: buffer,
      })

      if (!response.ok) {
        const body: { error?: string } = await response.json()
        throw new Error(body.error || 'Upload failed')
      }

      const data: ResumeUploadResponse = await response.json()
      setResult(data)
      onUploadComplete(data.metadata, data.questions)
    } catch (err) {
      setError(err instanceof Error && err.message || 'Failed to upload resume')
    } finally {
      setUploading(false)
    }
  }, [onUploadComplete])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [processFile])

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }, [processFile])

  const allSkills = result
    ? [...result.metadata.detectedFrameworks, ...result.metadata.detectedSkills, ...result.metadata.detectedTechnologies]
    : []

  return (
    <div className="rounded-lg bg-surface p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold">Your resume</h2>
          <p className="text-xs text-muted mt-0.5">Used to write practice questions about your own work</p>
        </div>
        {result && (
          <span className="rounded-full border border-accent bg-accent-soft px-3 py-1 text-xs text-accent">
            {result.metadata.experienceLevel.charAt(0).toUpperCase() + result.metadata.experienceLevel.slice(1)} Level
          </span>
        )}
      </div>

      {/* Upload zone — hidden once uploaded */}
      {!result && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all ${
            isDragging
              ? 'border-accent bg-accent-soft'
              : 'border-line hover:border-line hover:bg-wash'
          }`}
        >
          <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={onFileChange} />

          {uploading ? (
            <>
              <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-muted">Analysing resume...</p>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 text-accent" />
              <div className="text-center">
                <p className="text-sm font-medium text-ink">Drop your PDF resume here</p>
                <p className="text-xs text-muted mt-1">or click to browse · max 10 MB</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-bad-soft border border-bad p-3">
          <AlertCircle className="w-4 h-4 text-bad shrink-0 mt-0.5" />
          <p className="text-xs text-bad">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-3.5 h-3.5 text-bad" /></button>
        </div>
      )}

      {/* Success state */}
      {result && (
        <div className="space-y-4">
          {/* File info */}
          <div className="flex items-center gap-3 rounded-lg bg-accent-soft border border-accent p-3">
            <FileText className="w-5 h-5 text-accent shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-accent truncate">{result.metadata.fileName}</p>
              <p className="text-xs text-muted">{result.message}</p>
            </div>
            <CheckCircle className="w-5 h-5 text-accent shrink-0" />
          </div>

          {/* Detected skills */}
          {allSkills.length > 0 && (
            <div>
              <p className="text-xs text-muted mb-2">Detected skills</p>
              <div className="flex flex-wrap gap-1.5">
                {allSkills.map((skill) => (
                  <span key={skill} className="rounded-full border border-line bg-wash px-2.5 py-0.5 text-xs text-muted">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Questions toggle */}
          <button
            onClick={() => setShowQuestions(v => !v)}
            className="flex w-full items-center justify-between rounded-lg border border-line bg-wash px-4 py-2.5 text-sm text-muted hover:bg-wash transition-colors"
          >
            <span>{result.questions.length} interview questions generated</span>
            {showQuestions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showQuestions && (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {result.questions.map((q, i) => (
                <li key={i} className="rounded-lg border border-line bg-wash p-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-xs font-medium ${CATEGORY_COLOR[q.category] ?? 'text-muted'}`}>
                      {q.category}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 text-xs font-medium ${DIFFICULTY_COLOR[q.difficulty]}`}>
                      {q.difficulty}
                    </span>
                    <span className="ml-auto text-xs text-muted">{q.skill}</span>
                  </div>
                  <p className="text-xs text-ink leading-relaxed">{q.question}</p>
                </li>
              ))}
            </ul>
          )}

          {/* Re-upload */}
          <button
            onClick={() => { setResult(null); setError(null) }}
            className="text-xs text-muted hover:text-muted transition-colors"
          >
            Upload a different resume
          </button>
        </div>
      )}
    </div>
  )
}

export default memo(ResumeUpload)
