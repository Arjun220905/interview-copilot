export async function generateInterviewReport(
    transcript: string
  ) {
    /*
    ========================================
    SIMPLE MOCK ANALYSIS
    ========================================
    */
  
    const lowerTranscript =
      transcript.toLowerCase()
  
    /*
    ========================================
    DETECT SKILLS
    ========================================
    */
  
    const strengths = []
  
    if (
      lowerTranscript.includes(
        'react'
      )
    ) {
      strengths.push(
        'Good React knowledge'
      )
    }
  
    if (
      lowerTranscript.includes(
        'socket'
      )
    ) {
      strengths.push(
        'Understands realtime systems'
      )
    }
  
    if (
      lowerTranscript.includes(
        'mongodb'
      )
    ) {
      strengths.push(
        'Database integration knowledge'
      )
    }
  
    /*
    ========================================
    DEFAULTS
    ========================================
    */
  
    return {
      communicationScore: 82,
  
      confidenceScore: 78,
  
      technicalScore:
        strengths.length > 1
          ? 88
          : 74,
  
      strengths:
        strengths.length > 0
          ? strengths
          : [
              'Clear communication',
            ],
  
      weaknesses: [
        'Could provide more structured answers',
        'Needs stronger STAR method usage',
      ],
  
      improvementSuggestions: [
        'Use measurable impact in answers',
        'Explain technical architecture more deeply',
        'Practice concise storytelling',
      ],
  
      hiringRecommendation:
        strengths.length >= 2
          ? 'Strong Hire'
          : 'Hire',
    }
  }