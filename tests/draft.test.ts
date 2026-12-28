import { expect, it } from 'vitest'
import { currentGame } from '../shared/games/index.ts'
import { followClock, startDraft, tap, undo } from '../src/lib/draft.ts'
import { mirrorFor, spotStyle } from '../src/lib/map.ts'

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

it('goes round the options of a choice and undoes past the start', () => {
  let d = draft
  for (let i = 0; i < 4; i++) d = tap(d, field('stage'))
  expect(d.report.values.stage).toBe(0)
  expect(undo(d).report.values.stage).toBe(3)
})

it('turns the map for red and for the opposite stands', () => {
  // The amp is at the top left for blue, seen with blue on the left.
  const spot = { phase: 'teleop', x: 5, y: 0, width: 50, height: 20 }
  const place = (station: 'red1' | 'blue1', side: 'left' | 'right') => {
    const { left, top } = spotStyle(spot, mirrorFor(station, side))
    return [left, top]
  }
  expect(place('blue1', 'left')).toEqual(['5%', '0%'])
  expect(place('red1', 'left')).toEqual(['45%', '0%'])
  expect(place('blue1', 'right')).toEqual(['45%', '80%'])
  expect(place('red1', 'right')).toEqual(['5%', '80%'])
})
