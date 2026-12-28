import type { MatchReport } from '../shared/report.ts'

export function makeReport(change: Partial<MatchReport> = {}): MatchReport {
  return {
    id: '00ff10a2b3c4d5e6',
    revision: 1,
    season: 2024,
    gameRevision: 1,
    event: '2024casj',
    matchLevel: 'qual',
    matchNumber: 42,
    team: '254',
    station: 'blue2',
    scout: 'Sam',
    startedAt: 1711200000,
    values: { autoSpeaker: 3, autoLeave: 1, speaker: 6, ampedSpeaker: 4, missed: 2, stage: 3 },
    tags: ['fast', 'groundIntake'],
    note: 'Quick cycles from the source',
    ...change,
  }
}

export function makeReports(count: number, change: Partial<MatchReport> = {}): MatchReport[] {
  return Array.from({ length: count }, (_, i) =>
    makeReport({ id: i.toString(16).padStart(16, '0'), matchNumber: i + 1, ...change }),
  )
}
