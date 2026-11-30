import { apiFetch } from '../../services/auth.service'
import { useState, useRef, useCallback, memo } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle, X, ChevronDown, ChevronUp } from 'lucide-react'
import type { ResumeMetadata, GeneratedQuestion, ResumeUploadResponse } from '../../types/resume'

interface Props {
  onUploadComplete: (metadata: ResumeMetadata, questions: GeneratedQuestion[]) => void
}

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  medium: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  hard: 'text-red-400 bg-red-400/10 border-red-400/20',
}

const CATEGORY_COLOR: Record<string, string> = {
  technical: 'text-indigo-400',
  behavioral: 'text-purple-400',
  'system-design': 'text-cyan-400',
  project: 'text-emerald-400',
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
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold">Resume-Aware AI Interviewer</h2>
          <p className="text-xs text-white/50 mt-0.5">Upload your resume to get personalised interview questions</p>
        </div>
        {result && (
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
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
          className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 cursor-pointer transition-all ${
            isDragging
              ? 'border-indigo-400 bg-indigo-500/10'
              : 'border-white/15 hover:border-white/30 hover:bg-white/5'
          }`}
        >
          <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={onFileChange} />

          {uploading ? (
            <>
              <div className="w-10 h-10 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-white/60">Analysing resume...</p>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Upload className="w-6 h-6 text-indigo-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-white/80">Drop your PDF resume here</p>
                <p className="text-xs text-white/40 mt-1">or click to browse · max 10 MB</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/20 p-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-400">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-3.5 h-3.5 text-red-400" /></button>
        </div>
      )}

      {/* Success state */}
      {result && (
        <div className="space-y-4">
          {/* File info */}
          <div className="flex items-center gap-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
            <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-emerald-300 truncate">{result.metadata.fileName}</p>
              <p className="text-xs text-white/40">{result.message}</p>
            </div>
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          </div>

          {/* Detected skills */}
          {allSkills.length > 0 && (
            <div>
              <p className="text-xs text-white/50 mb-2">Detected skills</p>
              <div className="flex flex-wrap gap-1.5">
                {allSkills.map((skill) => (
                  <span key={skill} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/70">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Questions toggle */}
          <button
            onClick={() => setShowQuestions(v => !v)}
            className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/70 hover:bg-white/10 transition-colors"
          >
            <span>{result.questions.length} interview questions generated</span>
            {showQuestions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showQuestions && (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {result.questions.map((q, i) => (
                <li key={i} className="rounded-lg border border-white/8 bg-white/3 p-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-medium ${CATEGORY_COLOR[q.category] ?? 'text-white/50'}`}>
                      {q.category}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${DIFFICULTY_COLOR[q.difficulty]}`}>
                      {q.difficulty}
                    </span>
                    <span className="ml-auto text-[10px] text-white/30">{q.skill}</span>
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed">{q.question}</p>
                </li>
              ))}
            </ul>
          )}

          {/* Re-upload */}
          <button
            onClick={() => { setResult(null); setError(null) }}
            className="text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            Upload a different resume
          </button>
        </div>
      )}
    </div>
  )
}

export default memo(ResumeUpload)
