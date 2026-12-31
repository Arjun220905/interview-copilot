import express from 'express'

import Interview from '../models/interview.model.js'
import User from '../models/user.model.js'
import { generateInterviewReport, usableLines } from '../services/report.service.js'
import {
  enrichInterviewForReplay,
} from '../services/replay-analytics.service.js'

const router = express.Router()

/*
========================================
GET ALL INTERVIEWS
========================================
*/

router.get(
  '/',
  async (_, res) => {
    try {
      const [interviews, user] = await Promise.all([
        Interview.find({ userId: res.locals.userId }).sort({ createdAt: -1 }).lean(),
        User.findById(res.locals.userId),
      ])

      // Scored on read, so sessions saved with older reports show current scores.
      res.json(
        interviews.map((interview) => ({
          ...interview,
          transcripts: usableLines(interview.transcripts),
          report: generateInterviewReport(interview.transcripts, user?.name),
        }))
      )
    } catch (error) {
      console.log(error)

      res.status(500).json({
        error:
          'Failed to fetch interviews',
      })
    }
  }
)

/*
========================================
GET SINGLE INTERVIEW (for replay)
========================================
*/

router.get(
  '/:id',
  async (req, res) => {
    try {
      const interview =
        await Interview.findOne({ _id: req.params.id, userId: res.locals.userId }).lean()

      if (!interview) {
        return res
          .status(404)
          .json({
            error: 'Interview not found',
          })
      }

      const user = await User.findById(res.locals.userId)

      const payload =
        enrichInterviewForReplay(
          interview as Record<
            string,
            unknown
          >,
        user?.name
        )

      res.json(payload)
    } catch (error) {
      console.log(error)
      res.status(500).json({
        error: 'Failed to fetch interview',
      })
    }
  }
)

export default router