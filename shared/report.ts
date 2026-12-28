import { findGame } from './games/index.ts'
import type { Field, GameDefinition } from './games/index.ts'

export const matchLevels = ['practice', 'qual', 'playoff'] as const
export const stations = ['red1', 'red2', 'red3', 'blue1', 'blue2', 'blue3'] as const

export type MatchLevel = (typeof matchLevels)[number]
export type Station = (typeof stations)[number]

/** One scout's record of one robot in one match. */
export interface MatchReport {
  /** 16 hex characters, made on the scout's device. Repeats are matched on it. */
  id: string
  /** Goes up by one on every edit. The highest revision wins. */
  revision: number
  season: number
  gameRevision: number
  event: string
  matchLevel: MatchLevel
  matchNumber: number
  /** Digits plus an optional letter, because offseason second robots are "254B". */
  team: string
  station: Station
  scout: string
  /** Unix time in seconds. */
  startedAt: number
  /** Field id to count, 0/1, or option index. Zeroes may be left out. */
  values: Record<string, number>
  tags: string[]
  note: string
}

export const limits = { note: 200, scout: 40, count: 999, matchNumber: 999 }
export const teamPattern = /^[1-9][0-9]{0,4}[A-Z]?$/
export const eventPattern = /^[a-z0-9]{1,16}$/

export function newReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function maxValue(field: Field): number {
  if (field.kind === 'toggle') return 1
  if (field.kind === 'choice') return field.options.length - 1
  return limits.count
}

function pointsFor(field: Field, value: number): number {
  return field.kind === 'choice' ? (field.options[value]?.points ?? 0) : field.points * value
}

export function scoreReport(game: GameDefinition, values: MatchReport['values']): number {
  return game.fields.reduce((sum, field) => sum + pointsFor(field, values[field.id] ?? 0), 0)
}

const levelLetter: Record<MatchLevel, string> = { practice: 'P', qual: 'Q', playoff: 'M' }

export function matchName(report: Pick<MatchReport, 'matchLevel' | 'matchNumber'>): string {
  return `${levelLetter[report.matchLevel]}${report.matchNumber}`
}

export type Parsed = { ok: true; report: MatchReport } | { ok: false; error: string }

/** Checks untrusted input, from a QR code or an upload, and drops unknown keys. */
export function parseReport(input: unknown): Parsed {
  const fail = (error: string): Parsed => ({ ok: false, error })
  if (typeof input !== 'object' || input === null) return fail('Report is not an object')
  const r = input as Record<string, unknown>

  const isInt = (value: unknown, min: number, max: number): value is number =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max

  if (typeof r.id !== 'string' || !/^[0-9a-f]{16}$/.test(r.id)) return fail('Bad report id')
  if (!isInt(r.revision, 1, 1e6)) return fail('Bad revision')
  if (!isInt(r.season, 1992, 9999) || !isInt(r.gameRevision, 1, 1e6)) return fail('Bad game')
  const game = findGame(r.season, r.gameRevision)
  if (!game) return fail(`Unknown game ${r.season} revision ${r.gameRevision}`)
  if (typeof r.event !== 'string' || !eventPattern.test(r.event)) return fail('Bad event code')
  const matchLevel = matchLevels.find((level) => level === r.matchLevel)
  if (!matchLevel) return fail('Bad match type')
  if (!isInt(r.matchNumber, 1, limits.matchNumber)) return fail('Bad match number')
  if (typeof r.team !== 'string' || !teamPattern.test(r.team)) return fail('Bad team number')
  const station = stations.find((name) => name === r.station)
  if (!station) return fail('Bad station')
  if (typeof r.scout !== 'string' || !r.scout.trim() || r.scout.length > limits.scout) {
    return fail('Bad scout name')
  }
  if (!isInt(r.startedAt, 1, 1e11)) return fail('Bad start time')
  if (typeof r.note !== 'string' || r.note.length > limits.note) return fail('Bad note')
  if (typeof r.values !== 'object' || r.values === null) return fail('Bad values')
  if (!Array.isArray(r.tags)) return fail('Bad tags')

  const rawValues = r.values as Record<string, unknown>
  const values: Record<string, number> = {}
  for (const field of game.fields) {
    const value = Object.hasOwn(rawValues, field.id) ? rawValues[field.id] : 0
    if (!isInt(value, 0, maxValue(field))) return fail(`Bad value for ${field.id}`)
    if (value > 0) values[field.id] = value
  }
  const rawTags: unknown[] = r.tags
  const tags = game.tags.filter((tag) => rawTags.includes(tag.id)).map((tag) => tag.id)

  return {
    ok: true,
    report: {
      id: r.id,
      revision: r.revision,
      season: r.season,
      gameRevision: r.gameRevision,
      event: r.event,
      matchLevel,
      matchNumber: r.matchNumber,
      team: r.team,
      station,
      scout: r.scout,
      startedAt: r.startedAt,
      values,
      tags,
      note: r.note,
    },
  }
}
