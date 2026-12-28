import { decodeBase45, encodeBase45 } from './base45.ts'
import { findGame } from './games/index.ts'
import type { GameDefinition } from './games/index.ts'
import { matchLevels, parseReport, stations } from './report.ts'
import type { MatchReport } from './report.ts'

/**
 * The text inside a QR code: "PROWL:" and then Base45 of
 *
 *   format, season, game revision, event, scout, report count, reports...
 *
 * Event and scout are written once because one phone rarely has more than one
 * of each. Every code holds whole reports, so codes can be scanned in any order
 * and a missed one doesn't spoil the others.
 */
const prefix = 'PROWL:'
const format = 1
/** Keeps a code near 60 modules wide, which older phone cameras read easily. */
const targetBytes = 220
/** 2024-01-01, so that times need one byte less. */
const epoch = 1704067200

class Writer {
  bytes: number[] = []

  int(value: number) {
    while (value > 127) {
      this.bytes.push((value % 128) | 128)
      value = Math.floor(value / 128)
    }
    this.bytes.push(value)
  }

  text(value: string) {
    const utf8 = new TextEncoder().encode(value)
    this.int(utf8.length)
    this.bytes.push(...utf8)
  }
}

class Reader {
  private position = 0
  private readonly bytes: Uint8Array

  constructor(bytes: Uint8Array) {
    this.bytes = bytes
  }

  take(length: number): Uint8Array {
    const end = this.position + length
    if (end > this.bytes.length) throw new Error('Code is cut short')
    const part = this.bytes.slice(this.position, end)
    this.position = end
    return part
  }

  int(): number {
    let value = 0
    for (let scale = 1; scale < 2 ** 49; scale *= 128) {
      const byte = this.take(1)[0]
      value += (byte & 127) * scale
      if (byte < 128) return value
    }
    throw new Error('Number is too long')
  }

  text(): string {
    return new TextDecoder('utf-8', { fatal: true }).decode(this.take(this.int()))
  }

  get done() {
    return this.position === this.bytes.length
  }
}

function writeReport(out: Writer, game: GameDefinition, report: MatchReport) {
  for (let i = 0; i < 16; i += 2) out.bytes.push(parseInt(report.id.slice(i, i + 2), 16))
  out.int(report.revision)
  out.int(matchLevels.indexOf(report.matchLevel) * 8 + stations.indexOf(report.station))
  out.int(report.matchNumber)
  // Team number, then 0 for no letter or 1 to 26 for A to Z.
  const letter = report.team.match(/[A-Z]$/)
  out.int(parseInt(report.team, 10) * 27 + (letter ? letter[0].charCodeAt(0) - 64 : 0))
  out.int(Math.max(0, report.startedAt - epoch))
  for (const field of game.fields) out.int(report.values[field.id] ?? 0)
  out.int(game.tags.reduce((sum, tag, i) => sum + (report.tags.includes(tag.id) ? 2 ** i : 0), 0))
  out.text(report.note)
}

function readReport(input: Reader, game: GameDefinition, shared: Partial<MatchReport>): MatchReport {
  const id = Array.from(input.take(8), (byte) => byte.toString(16).padStart(2, '0')).join('')
  const revision = input.int()
  const place = input.int()
  const matchNumber = input.int()
  const teamCode = input.int()
  const letter = teamCode % 27
  const startedAt = input.int() + epoch
  const values = Object.fromEntries(game.fields.map((field) => [field.id, input.int()]))
  const tagBits = input.int()
  const parsed = parseReport({
    ...shared,
    id,
    revision,
    matchLevel: matchLevels[Math.floor(place / 8)],
    station: stations[place % 8],
    matchNumber,
    team: `${Math.floor(teamCode / 27)}${letter ? String.fromCharCode(64 + letter) : ''}`,
    startedAt,
    values,
    tags: game.tags.filter((_, i) => Math.floor(tagBits / 2 ** i) % 2 === 1).map((tag) => tag.id),
    note: input.text(),
  })
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.report
}

export interface Packet {
  text: string
  reports: MatchReport[]
}

/** Packs reports into as few easy-to-scan QR codes as possible. */
export function encodePackets(reports: MatchReport[]): Packet[] {
  const groups = new Map<string, MatchReport[]>()
  for (const report of reports) {
    const key = JSON.stringify([report.season, report.gameRevision, report.event, report.scout])
    groups.set(key, [...(groups.get(key) ?? []), report])
  }

  const packets: Packet[] = []
  for (const group of groups.values()) {
    const { season, gameRevision, event, scout } = group[0]
    const game = findGame(season, gameRevision)
    if (!game) continue

    const header = new Writer()
    header.int(format)
    header.int(season)
    header.int(gameRevision)
    header.text(event)
    header.text(scout)

    let batch: MatchReport[] = []
    let body: number[] = []
    const flush = () => {
      if (batch.length === 0) return
      const bytes = Uint8Array.from([...header.bytes, batch.length, ...body])
      packets.push({ text: prefix + encodeBase45(bytes), reports: batch })
      batch = []
      body = []
    }
    for (const report of group) {
      const out = new Writer()
      writeReport(out, game, report)
      if (header.bytes.length + 1 + body.length + out.bytes.length > targetBytes) flush()
      batch.push(report)
      body.push(...out.bytes)
    }
    flush()
  }
  return packets
}

/** Reads a scanned code. Throws an Error whose message can be shown to a lead. */
export function decodePacket(text: string): MatchReport[] {
  if (!text.startsWith(prefix)) throw new Error('This is not a prowl code')
  let input: Reader
  try {
    input = new Reader(decodeBase45(text.slice(prefix.length)))
  } catch {
    throw new Error('This code is damaged. Scan it again')
  }
  if (input.int() !== format) throw new Error('This code is from another version of prowl. Update both devices')
  const season = input.int()
  const gameRevision = input.int()
  const game = findGame(season, gameRevision)
  if (!game) throw new Error(`This code is for a game this device doesn't know (${season}). Update prowl`)
  const shared = { season, gameRevision, event: input.text(), scout: input.text() }
  const count = input.int()
  const reports: MatchReport[] = []
  for (let i = 0; i < count; i++) reports.push(readReport(input, game, shared))
  if (count === 0 || !input.done) throw new Error('This code is damaged. Scan it again')
  return reports
}
