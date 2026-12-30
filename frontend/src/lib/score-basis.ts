import type { ReportData } from '../types/replay-analytics'

// Says whose words were scored, so a wrong guess about the speaker is easy to spot.
export function scoreBasis(report: ReportData) {
  if (!report.speaker) return 'No finished captions were saved, so there is nothing to score.'
  if (report.communicationScore === null) return `${report.speaker} said ${report.wordCount} words, which is too little to score.`
  return `Scored from ${report.answerCount} ${report.answerCount === 1 ? 'answer' : 'answers'} by ${report.speaker}.`
}

const normalize = (name: string | null | undefined) => (name?.trim() || 'Speaker').toLowerCase().replace(/\s+/g, ' ')

export function sameSpeaker(speaker: string | null | undefined, scored: string | null) {
  return scored !== null && normalize(speaker) === normalize(scored)
}
