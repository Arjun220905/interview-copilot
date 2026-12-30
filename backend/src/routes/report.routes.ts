import express from 'express'

import Interview from '../models/interview.model.js'
import User from '../models/user.model.js'
import { generateInterviewReport } from '../services/report.service.js'

const router = express.Router()

router.post('/:id', async (req, res) => {
  try {
    const [interview, user] = await Promise.all([
      Interview.findOne({ _id: req.params.id, userId: res.locals.userId }),
      User.findById(res.locals.userId),
    ])
    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' })
    }

    const report = generateInterviewReport(interview.transcripts, user?.name)
    interview.report = report
    await interview.save()
    res.json(report)
  } catch (error) {
    console.log(error)
    res.status(500).json({ error: 'Failed to generate report' })
  }
})

export default router
