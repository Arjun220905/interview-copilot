import mongoose from 'mongoose'

const transcriptSchema =
  new mongoose.Schema({
    speaker: String,
    text: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
    // Per-caption analytics snapshot for replay
    grammarScore: { type: Number, default: null },
    clarityScore: { type: Number, default: null },
    confidenceScore: { type: Number, default: null },
    fillerCount: { type: Number, default: 0 },
    fillerWords: { type: [String], default: [] },
  })

const suggestionSchema =
  new mongoose.Schema({
    text: String,

    timestamp: {
      type: Date,
      default: Date.now,
    },

    category: {
      type: String,
      default: 'Copilot',
    },
  })

const interviewSchema =
  new mongoose.Schema(
    {
      userId: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref: 'User',
      },

      meetingId: String,

      meetingUrl: {
        type: String,
        default: null,
      },

      status: {
        type: String,
        enum: [
          'live',
          'completed',
          'error',
        ],
        default: 'live',
      },

      transcripts: [
        transcriptSchema,
      ],

      suggestions: [
        suggestionSchema,
      ],

      report: {
        type: Object,
        default: null,
      },

      // Confidence analytics summary — updated after each finalized caption
      confidenceSummary: {
        type: Object,
        default: null,
      },

      // Resume upload metadata
      resumeMetadata: {
        type: Object,
        default: null,
      },

      // AI-generated questions from resume
      resumeQuestions: {
        type: Array,
        default: [],
      },
    },

    {
      timestamps: true,
    }
  )

const Interview =
  mongoose.model(
    'Interview',
    interviewSchema
  )

export default Interview