import { expect, it } from 'vitest'
import { currentGame } from '../shared/games/index.ts'
import { followClock, startDraft, tap, undo } from '../src/lib/draft.ts'

const start = 1_711_200_000_000
const draft = startDraft(
  { event: '2024casj', matchLevel: 'qual', matchNumber: 1, team: '254', station: 'red1', scout: 'Sam' },
  start,
)
const field = (id: string) => currentGame.fields.find((f) => f.id === id)!

it('undoes taps in reverse order, across phases', () => {
  let d = tap(draft, field('autoSpeaker'))
  d = tap(d, field('autoLeave'))
  d = followClock(d, start + 20_000)
  d = tap(d, field('speaker'))
  d = undo(d)
  expect(d.report.values).toEqual({ autoSpeaker: 1, autoLeave: 1, speaker: 0 })
  d = undo(undo(d))
  expect(d.report.values).toEqual({ autoSpeaker: 0, autoLeave: 0, speaker: 0 })
  expect(undo(d)).toBe(d)
})

it('moves through the match with the clock', () => {
  expect(followClock(draft, start + 17_999)).toBe(draft)
  expect(followClock(draft, start + 18_000)).toMatchObject({ stage: 'live', phaseIndex: 1 })
  expect(followClock(draft, start + 155_999).stage).toBe('live')
  // Reopening the app long after the match goes straight to the notes.
  expect(followClock(draft, start + 3_600_000).stage).toBe('finish')
})
