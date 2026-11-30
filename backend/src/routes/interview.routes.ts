import express from 'express'

import Interview from '../models/interview.model.js'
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
      const interviews =
        await Interview.find({ userId: res.locals.userId }).sort({
          createdAt: -1,
        })

      res.json(interviews)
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

      const payload =
        enrichInterviewForReplay(
          interview as Record<
            string,
            unknown
          >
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