import { currentGame, findGame } from '../../shared/games/index.ts'
import type { Field, GameDefinition } from '../../shared/games/index.ts'
import { maxValue, newReportId } from '../../shared/report.ts'
import type { MatchReport } from '../../shared/report.ts'

/**
 * The report being worked on. It is saved after every tap, so closing the app
 * or running out of battery in a match loses nothing.
 */
export interface Draft {
  stage: 'live' | 'finish'
  /** Changing a report that was already saved. */
  editing: boolean
  phaseIndex: number
  /** Milliseconds. */
  phaseStartedAt: number
  /** Field ids tapped during the match, oldest first, for undo. */
  taps: string[]
  report: MatchReport
}

type MatchSetup = Pick<
  MatchReport,
  'event' | 'matchLevel' | 'matchNumber' | 'team' | 'station' | 'scout'
>

export function startDraft(setup: MatchSetup, now: number): Draft {
  return {
    stage: 'live',
    editing: false,
    phaseIndex: 0,
    phaseStartedAt: now,
    taps: [],
    report: {
      ...setup,
      id: newReportId(),
      revision: 1,
      season: currentGame.season,
      gameRevision: currentGame.revision,
      startedAt: Math.floor(now / 1000),
      values: {},
      tags: [],
      note: '',
    },
  }
}

export function editDraft(report: MatchReport): Draft {
  return {
    stage: 'finish',
    editing: true,
    phaseIndex: 0,
    phaseStartedAt: 0,
    taps: [],
    report: { ...report, revision: report.revision + 1 },
  }
}

export function gameOf(report: MatchReport): GameDefinition {
  const game = findGame(report.season, report.gameRevision)
  if (!game) throw new Error(`Unknown game ${report.season} revision ${report.gameRevision}`)
  return game
}

export function setValue(draft: Draft, field: Field, value: number): Draft {
  const clamped = Math.min(maxValue(field), Math.max(0, value))
  return {
    ...draft,
    report: { ...draft.report, values: { ...draft.report.values, [field.id]: clamped } },
  }
}

/** A press on the live screen: counters go up by one, toggles flip. */
export function tap(draft: Draft, field: Field): Draft {
  const value = draft.report.values[field.id] ?? 0
  const next = setValue(draft, field, field.kind === 'toggle' ? 1 - value : value + 1)
  return { ...next, taps: [...draft.taps, field.id] }
}

export function undo(draft: Draft): Draft {
  const field = gameOf(draft.report).fields.find((f) => f.id === draft.taps.at(-1))
  if (!field) return draft
  const value = draft.report.values[field.id] ?? 0
  const next = setValue(draft, field, field.kind === 'toggle' ? 1 - value : value - 1)
  return { ...next, taps: draft.taps.slice(0, -1) }
}

export function nextPhase(draft: Draft, now: number): Draft {
  if (draft.phaseIndex + 1 >= gameOf(draft.report).phases.length) {
    return { ...draft, stage: 'finish' }
  }
  return { ...draft, phaseIndex: draft.phaseIndex + 1, phaseStartedAt: now }
}

/** Moves on when a phase's time is up. Returns the same draft if it isn't. */
export function followClock(draft: Draft, now: number): Draft {
  let current = draft
  while (current.stage === 'live') {
    const phase = gameOf(current.report).phases[current.phaseIndex]
    const end = current.phaseStartedAt + (phase.seconds + phase.graceSeconds) * 1000
    if (now < end) break
    current = nextPhase(current, end)
  }
  return current
}
