import express from 'express'

import Interview from '../models/interview.model.js'

import {
  generateInterviewReport,
} from '../services/report.service.js'

const router = express.Router()

router.post(
  '/:id',
  async (req, res) => {
    try {
      const interview =
        await Interview.findById(
          req.params.id
        )

      if (!interview) {
        return res.status(404).json({
          error:
            'Interview not found',
        })
      }

      /*
      ========================================
      COMBINE TRANSCRIPTS
      ========================================
      */

      const transcript =
        interview.transcripts
          .map(
            (t: any) =>
              `${t.speaker}: ${t.text}`
          )
          .join('\n')

      /*
      ========================================
      GENERATE REPORT
      ========================================
      */

      const report =
        await generateInterviewReport(
          transcript
        )

      /*
      ========================================
      SAVE REPORT
      ========================================
      */

      interview.report = report

      await interview.save()

      res.json(report)
    } catch (error) {
      console.log(error)

      res.status(500).json({
        error:
          'Failed to generate report',
      })
    }
  }
)

export default router