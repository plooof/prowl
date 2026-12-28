import { expect, it } from 'vitest'
import { currentGame, findGame } from '../shared/games/index.ts'
import { parseReport, scoreReport } from '../shared/report.ts'
import { makeReport } from './fixtures.ts'

it('defines a game the screens and codes can use', () => {
  expect(findGame(currentGame.season, currentGame.revision)).toBe(currentGame)
  const ids = currentGame.fields.map((field) => field.id)
  expect(new Set(ids).size).toBe(ids.length)
  const phases = [...currentGame.phases.map((phase) => phase.id), 'after']
  for (const field of currentGame.fields) expect(phases).toContain(field.phase)
  // Tags travel as bits of one number.
  expect(currentGame.tags.length).toBeLessThanOrEqual(48)
})

it('scores a Crescendo robot', () => {
  // 3 auto speaker, leave, 6 speaker, 4 amplified, climbed and spotlit.
  expect(scoreReport(currentGame, makeReport().values)).toBe(15 + 2 + 12 + 20 + 4)
})

it.each([
  ['id', 'nope'],
  ['team', '0'],
  ['team', '254b'],
  ['event', 'San Jose'],
  ['scout', ' '],
  ['station', 'red4'],
  ['matchNumber', 1.5],
  ['revision', 0],
  ['season', 1999],
  ['values', { speaker: -1 }],
  ['values', { stage: 4 }],
  ['note', 'x'.repeat(201)],
])('refuses a bad %s', (key, value) => {
  expect(parseReport({ ...makeReport(), [key]: value }).ok).toBe(false)
})
