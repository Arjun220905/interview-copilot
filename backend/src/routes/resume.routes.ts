import { userRoom } from '../middleware/auth.js'
import express from 'express'
import { Server } from 'socket.io'
import { extractTextFromPDF, detectSkills, generateQuestionsFromResume } from '../services/resume.service.js'
import Interview from '../models/interview.model.js'

/*
========================================
RESUME ROUTES FACTORY
Accepts io so it can emit ai-question events.
========================================
*/

export function createResumeRouter(io: Server) {
  const router = express.Router()

  /*
  ========================================
  POST /api/resume/upload
  Accepts raw PDF as application/octet-stream or
  base64-encoded JSON body { fileName, data: base64 }
  No multer needed — keeps dependencies minimal.
  ========================================
  */

  router.post('/upload', express.raw({ type: 'application/octet-stream', limit: '10mb' }), async (req, res) => {
    try {
      let pdfBuffer: Buffer
      let fileName = 'resume.pdf'

      if (Buffer.isBuffer(req.body) && req.body.length > 0) {
        // Raw binary upload
        pdfBuffer = req.body
        fileName = (req.headers['x-file-name'] as string) || 'resume.pdf'
      } else {
        return res.status(400).json({ error: 'Send PDF as application/octet-stream body' })
      }

      // Extract text
      const rawText = extractTextFromPDF(pdfBuffer)

      if (rawText.trim().length < 20) {
        return res.status(422).json({ error: 'Could not extract readable text from PDF. Please ensure the PDF is not scanned/image-only.' })
      }

      // Detect skills
      const skillData = detectSkills(rawText)

      const metadata = {
        fileName,
        uploadedAt: new Date(),
        rawTextLength: rawText.length,
        ...skillData,
      }

      // Generate questions
      const questions = generateQuestionsFromResume(skillData)

      // Persist to the most recent interview document (non-blocking)
      const latestInterview = await Interview.findOne({ userId: res.locals.userId }).sort({ createdAt: -1 })
      if (latestInterview) {
        latestInterview.resumeMetadata = metadata
        latestInterview.resumeQuestions = questions
        latestInterview.save().catch((err: Error) => {
          console.error('Failed to save resume metadata:', err)
        })
      }

      // Emit first question immediately via socket
      if (questions.length > 0) {
        io.to(userRoom(res.locals.userId)).emit('ai-question', {
          question: questions[0],
          index: 0,
          total: questions.length,
          allQuestions: questions,
        })
      }

      res.json({
        success: true,
        metadata,
        questions,
        message: `Detected ${skillData.detectedSkills.length + skillData.detectedFrameworks.length + skillData.detectedTechnologies.length} skills. Generated ${questions.length} questions.`,
      })
    } catch (error) {
      console.error('Resume upload error:', error)
      res.status(500).json({ error: 'Failed to process resume' })
    }
  })

  /*
  ========================================
  POST /api/resume/next-question
  Emits the next question in the queue by index.
  ========================================
  */

  router.post('/next-question', express.json(), async (req, res) => {
    try {
      const { index, questions } = req.body as { index: number; questions: any[] }

      if (!Array.isArray(questions) || index >= questions.length) {
        return res.status(400).json({ error: 'Invalid index or questions array' })
      }

      io.to(userRoom(res.locals.userId)).emit('ai-question', {
        question: questions[index],
        index,
        total: questions.length,
        allQuestions: questions,
      })

      res.json({ success: true })
    } catch (error) {
      res.status(500).json({ error: 'Failed to emit question' })
    }
  })

  return router
}
