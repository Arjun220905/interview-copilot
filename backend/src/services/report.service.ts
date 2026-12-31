import { analyzeSpeech } from './speech-analysis.service.js'
import { calculateConfidence } from './confidence.service.js'

/*
Scores one side of the conversation: the candidate's own answers.
Every number comes from what was said, and nothing is scored when there is too little to go on.
*/

export interface ReportLine {
  speaker?: string | null
  text?: string | null
  grammarScore?: number | null
  clarityScore?: number | null
  confidenceScore?: number | null
}

export interface InterviewReport {
  speaker: string | null // whose answers were scored
  answerCount: number
  wordCount: number
  communicationScore: number | null
  confidenceScore: number | null
  technicalScore: number | null // null when no technology came up
  grammarScore: number | null
  clarityScore: number | null
  confidenceRange: { low: number; high: number } | null
  fillerCount: number
  strengths: string[]
  weaknesses: string[]
  improvementSuggestions: string[]
}

const MIN_WORDS = 40

const TECHNOLOGIES: Array<[string, RegExp]> = [
  // "react" and "express" are also verbs, so lowercase needs a technical neighbour.
  ['React', /\bReact\b(?! (to|quickly)\b)|\breact\.?js\b|\breact (app|components?|hooks?|native|query|router|front ?end)\b|\b(in|with|used|using) react\b/],
  ['Next.js', /\bnext\.?js\b/i],
  ['Vue', /\bvue\b/i],
  ['Angular', /\bangular\b/i],
  ['Node.js', /\bnode(\.?js)?\b/i],
  ['Express', /\bexpress(\.?js)\b|\bExpress\b/],
  ['Django', /\bdjango\b/i],
  ['FastAPI', /\bfast ?api\b/i],
  ['Spring Boot', /\bspring ?boot\b/i],
  ['TypeScript', /\btypescript\b/i],
  ['JavaScript', /\bjavascript\b/i],
  ['Python', /\bpython\b/i],
  ['Java', /\bjava\b/i],
  ['Go', /\bgolang\b/i],
  ['MongoDB', /\bmongo ?(db)?\b/i],
  ['PostgreSQL', /\bpostgres(ql)?\b/i],
  ['MySQL', /\bmysql\b/i],
  ['SQL', /\bsql\b/i],
  ['Redis', /\bredis\b/i],
  ['Kafka', /\bkafka\b/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/i],
  ['AWS', /\baws\b/i],
  ['GraphQL', /\bgraphql\b/i],
  ['REST', /\brest(ful)? apis?\b/i],
  ['WebSockets', /\bweb ?sockets?\b|\bsocket\.?io\b/i],
  ['authentication', /\bjwt\b|\boauth\b|\bauthentication\b/i],
  ['caching', /\bcach(e|es|ed|ing)\b/i],
  ['indexing', /\bindex(es|ed|ing)\b/i],
  ['microservices', /\bmicro ?services?\b/i],
  ['CI', /\bci ?\/ ?cd\b|\bcontinuous integration\b/i],
  ['testing', /\b(unit|integration|end-to-end) tests?\b/i],
  ['machine learning', /\bmachine learning\b|\bpytorch\b|\btensorflow\b/i],
]

const REASONS = /\bbecause\b|\bso that\b|\btrade-?offs?\b|\binstead of\b|\brather than\b|\bthe reason\b/gi

const NUMBER = '(?:\\d[\\d.,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)'
// Spoken numbers run over several words: "one hundred and twenty five".
const QUANTITY = `${NUMBER}(?:[\\s-]+(?:and\\s+)?${NUMBER})*`
const RESULTS = new RegExp(
  `\\b${QUANTITY}\\s*(?:%|(?:percent|ms|milliseconds?|seconds?|minutes?|users?|customers?|requests?|records|rows|times|x)\\b)`,
  'gi',
)

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length
const label = (line: ReportLine) => line.speaker?.trim() || 'Speaker'
const normalize = (name: string) => name.toLowerCase().replace(/\s+/g, ' ').trim()

// Older records can be missing captions, or hold captions without text.
export function usableLines<T extends ReportLine>(lines: Array<T | null> | null | undefined): T[] {
  return (lines ?? []).filter((line): line is T => Boolean(line?.text?.trim()))
}

export function linesBy<T extends ReportLine>(lines: T[], speaker: string | null): T[] {
  return speaker === null ? [] : lines.filter((line) => normalize(label(line)) === normalize(speaker))
}

/*
The account holder is the candidate, so match their name first. A first name on its
own also matches, but "Sam Patel" is not "Sam Lee". If no name matches, use whoever
spoke the most outside of questions.
*/
export function findCandidate(lines: ReportLine[], accountName?: string | null): string | null {
  const speakers = new Map<string, { label: string; answered: number }>()
  for (const line of lines) {
    const statements = (line.text ?? '').match(/[^.!?]+[.!?]*/g) ?? []
    const words = statements.filter((s) => !s.trim().endsWith('?')).reduce((sum, s) => sum + countWords(s), 0)
    const entry = speakers.get(normalize(label(line))) ?? { label: label(line), answered: 0 }
    entry.answered += words
    speakers.set(normalize(label(line)), entry)
  }
  if (!speakers.size) return null

  const name = normalize(accountName ?? '')
  if (name) {
    const exact = speakers.get(name)
    if (exact) return exact.label
    const firstNameOnly = [...speakers.keys()].filter((s) => name.startsWith(`${s} `) || s.startsWith(`${name} `))
    if (firstNameOnly.length === 1) return speakers.get(firstNameOnly[0])!.label
  }
  return [...speakers.values()].reduce((a, b) => (b.answered > a.answered ? b : a)).label
}

export function generateInterviewReport(
  transcripts: Array<ReportLine | null> | null | undefined,
  accountName?: string | null,
): InterviewReport {
  const lines = usableLines(transcripts)
  const speaker = findCandidate(lines, accountName)
  const answers = linesBy(lines, speaker).map((line) => {
    const text = line.text!.trim()
    const speech = analyzeSpeech(text)
    return {
      text,
      words: countWords(text),
      fillers: speech.fillerCount,
      grammar: line.grammarScore ?? speech.grammarScore,
      clarity: line.clarityScore ?? speech.clarityScore,
      confidence: line.confidenceScore ?? calculateConfidence(text).confidenceScore,
    }
  })

  const wordCount = answers.reduce((sum, a) => sum + a.words, 0)
  const fillerCount = answers.reduce((sum, a) => sum + a.fillers, 0)
  const base = { speaker, answerCount: answers.length, wordCount, fillerCount }

  if (wordCount < MIN_WORDS) {
    return {
      ...base,
      communicationScore: null,
      confidenceScore: null,
      technicalScore: null,
      grammarScore: null,
      clarityScore: null,
      confidenceRange: null,
      strengths: [],
      weaknesses: [],
      improvementSuggestions: [],
    }
  }

  // Longer answers count for more than one-line replies.
  const weighted = (read: (a: (typeof answers)[number]) => number) =>
    answers.reduce((sum, a) => sum + read(a) * a.words, 0) / wordCount

  const communication = Math.round(weighted((a) => (a.grammar + a.clarity) / 2))
  const confidence = Math.round(weighted((a) => a.confidence))

  const spoken = answers.map((a) => a.text).join('\n')
  const technologies = TECHNOLOGIES.filter(([, pattern]) => pattern.test(spoken)).map(([name]) => name)
  const reasons = (spoken.match(REASONS) ?? []).length
  const results = spoken.match(RESULTS) ?? []
  // Half for naming the technology, a quarter each for giving reasons and measured results.
  const technical = technologies.length
    ? Math.round(Math.min(technologies.length / 6, 1) * 50 + Math.min(reasons / 4, 1) * 25 + Math.min(results.length / 3, 1) * 25)
    : null

  const strengths: string[] = []
  const weaknesses: string[] = []
  const improvementSuggestions: string[] = []
  const improve = (weakness: string, suggestion: string) => {
    weaknesses.push(weakness)
    improvementSuggestions.push(suggestion)
  }

  const fillerRate = (fillerCount / wordCount) * 100
  if (fillerRate <= 1) strengths.push(`Few filler words: ${fillerCount} in ${wordCount} words`)
  else if (fillerRate >= 4) {
    improve(`${fillerCount} filler words in ${wordCount} words`, 'Pause silently between points instead of filling the gap')
  }

  const leastSure = answers.reduce((a, b) => (b.confidence < a.confidence ? b : a))
  if (confidence >= 70) strengths.push('You sounded sure of your answers')
  else if (leastSure.confidence < 55) {
    improve(`Least certain answer: “${shorten(leastSure.text)}”`, 'Drop openers like “I think” and “maybe” when you know the answer')
  }

  if (technologies.length >= 3) strengths.push(`Named the technology you used: ${technologies.slice(0, 5).join(', ')}`)
  if (technologies.length) {
    if (reasons >= 2) strengths.push('Explained why you made your choices')
    else improve('Few reasons given for technical choices', 'Say why you picked each tool and what you gave up')
  }

  if (results.length) strengths.push(`Backed answers with numbers: ${[...new Set(results.map((r) => r.trim()))].slice(0, 3).join(', ')}`)
  else improve('No measured results', 'Add one number to each project: users, time saved or speed')

  const longest = Math.max(...answers.flatMap((a) => a.text.split(/[.!?]+/).map(countWords)))
  if (longest > 40) improve(`One sentence ran to ${longest} words`, 'Make one point per sentence, then stop')

  return {
    ...base,
    communicationScore: communication,
    confidenceScore: confidence,
    technicalScore: technical,
    grammarScore: Math.round(weighted((a) => a.grammar)),
    clarityScore: Math.round(weighted((a) => a.clarity)),
    confidenceRange: {
      low: leastSure.confidence,
      high: Math.max(...answers.map((a) => a.confidence)),
    },
    strengths,
    weaknesses,
    improvementSuggestions,
  }
}

function shorten(text: string) {
  const words = text.split(/\s+/)
  return words.length > 16 ? `${words.slice(0, 16).join(' ')}…` : text
}
