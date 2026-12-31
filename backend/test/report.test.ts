import assert from 'node:assert/strict'
import test from 'node:test'
import { findCandidate, generateInterviewReport } from '../src/services/report.service.js'
import { enrichInterviewForReplay } from '../src/services/replay-analytics.service.js'

const question = { speaker: 'Priya Rao', text: 'Can you walk me through a system you built and how you scaled it?' }
const strong = [
  { speaker: 'Sam Lee', text: 'I built a live chat service with Node.js, Redis and MongoDB. I chose Redis because reads were far more common than writes.' },
  { speaker: 'Sam Lee', text: 'I designed the caching layer with Docker and React on the front end. Response time fell by 40 percent, so that 2,000 users could join at once.' },
]
const weak = [
  { speaker: 'Sam Lee', text: 'Um, I think maybe we, like, used React and, um, I guess it was basically fine, you know, I am not sure.' },
  { speaker: 'Sam Lee', text: 'Uh, probably the database was, like, slow, and um, maybe we kind of fixed it, I guess, but I don\'t know how.' },
]

test('different interviews get different scores', () => {
  const good = generateInterviewReport([question, ...strong], 'Sam Lee')
  const poor = generateInterviewReport([question, ...weak], 'Sam Lee')
  assert.ok(good.communicationScore! > poor.communicationScore!)
  assert.ok(good.confidenceScore! > poor.confidenceScore!)
  assert.ok(good.technicalScore! > poor.technicalScore!)
  assert.match(good.strengths.join('\n'), /Redis/)
  assert.match(good.strengths.join('\n'), /40 percent, 2,000 users/)
  assert.match(poor.weaknesses.join('\n'), /filler words/)
  assert.equal(poor.weaknesses.length, poor.improvementSuggestions.length)
})

test('what the interviewer says does not change the scores', () => {
  const alone = generateInterviewReport(strong, 'Sam Lee')
  const interviewer = weak.map((line) => ({ ...line, speaker: 'Priya Rao' }))
  assert.deepEqual(generateInterviewReport([question, ...interviewer, ...strong], 'Sam Lee'), alone)
})

test('the candidate is found by name, then by who answered most', () => {
  const lines = [question, ...strong]
  assert.equal(findCandidate(lines, 'sam  lee'), 'Sam Lee')
  assert.equal(findCandidate(lines, 'Sam'), 'Sam Lee')
  assert.equal(findCandidate(lines, 'Someone Else'), 'Sam Lee')
  assert.equal(findCandidate([question, ...strong], 'Priya Rao'), 'Priya Rao')
  assert.equal(findCandidate([], 'Sam Lee'), null)
})

test('short or empty sessions are not scored', () => {
  for (const lines of [[], [question], [question, { speaker: 'Sam Lee', text: 'Yes, I have used React.' }]]) {
    const report = generateInterviewReport(lines, 'Sam Lee')
    assert.equal(report.communicationScore, null)
    assert.equal(report.confidenceScore, null)
    assert.equal(report.technicalScore, null)
    assert.deepEqual(report.weaknesses, [])
  }
})

test('technical detail is left out when no technology came up', () => {
  const text = 'I led the event team for our college festival. We planned the schedule together and I handled every sponsor call. I would react to problems early and express concerns directly.'
  const report = generateInterviewReport([{ speaker: 'Sam Lee', text }, { speaker: 'Sam Lee', text }], 'Sam Lee')
  assert.equal(report.technicalScore, null)
  assert.notEqual(report.communicationScore, null)
})

test('sharing a first name does not make the interviewer the candidate', () => {
  const lines = [{ speaker: 'Sam Patel', text: 'Hello and welcome to the interview.' }, ...strong.map((l) => ({ ...l, speaker: 'You' }))]
  assert.equal(findCandidate(lines, 'Sam Lee'), 'You')
})

test('the same speaker in different letter case is one person', () => {
  const split = [strong[0], { ...strong[1], speaker: 'SAM  LEE' }]
  assert.equal(generateInterviewReport(split, 'Sam Lee').answerCount, 2)
})

test('damaged records do not throw', () => {
  for (const transcripts of [undefined, null, [null], [{ speaker: 'Sam Lee' }], [{ text: 'Yes' }]]) {
    assert.equal(generateInterviewReport(transcripts, 'Sam Lee').communicationScore, null)
    assert.ok(enrichInterviewForReplay({ transcripts }, 'Sam Lee').report)
  }
})

test('replay counts the same filler words as the report', () => {
  const replay = enrichInterviewForReplay({ transcripts: [question, ...weak] }, 'Sam Lee') as any
  assert.ok(replay.report.fillerCount > 0)
  assert.equal(replay.fillerAnalytics.captionFillerSum, replay.report.fillerCount)
})

test('everyday verbs are not technology, and spoken numbers are quoted whole', () => {
  const text = 'I react quickly under pressure and express myself clearly in every meeting that I lead with my team at work. We cut the average waiting time for each caller to one hundred and twenty five milliseconds after changing how the desk was run day to day.'
  const report = generateInterviewReport([{ speaker: 'Sam Lee', text }], 'Sam Lee')
  assert.equal(report.technicalScore, null)
  assert.match(report.strengths.join('\n'), /one hundred and twenty five milliseconds/)
  const used = generateInterviewReport([{ speaker: 'Sam Lee', text: `${text} We built it with react hooks.` }], 'Sam Lee')
  assert.notEqual(used.technicalScore, null)
})
