import Dexie from 'dexie'
import type { EntityTable, Table } from 'dexie'
import type { MatchLevel, MatchReport, Station } from '../../shared/report.ts'
import type { Draft } from './draft.ts'

/** A report plus how far this device knows it has travelled. */
export interface StoredReport extends MatchReport {
  origin: 'scouted' | 'scanned'
  /** Highest revision a lead has scanned from this device. 0 for none. */
  handedRevision: number
  /** Highest revision the server has confirmed. 0 for none. */
  uploadedRevision: number
  /** Why the server refused the current revision, if it did. */
  rejected?: string
}

export interface Settings {
  scout: string
  event: string
  station: Station
  matchLevel: MatchLevel
  matchNumber: number
  teamKey: string
  layout: 'grid' | 'field'
  /** Which side of the field the blue alliance is on, from the scout's seat. */
  blueSide: 'left' | 'right'
}

export const defaultSettings: Settings = {
  scout: '',
  event: '',
  station: 'red1',
  matchLevel: 'qual',
  matchNumber: 1,
  teamKey: '',
  layout: 'grid',
  blueSide: 'left',
}

export const db = new Dexie('prowl') as Dexie & {
  reports: EntityTable<StoredReport, 'id'>
  /** Single rows, under the key 'current'. */
  drafts: Table<Draft, string>
  settings: Table<Settings, string>
}

db.version(1).stores({
  reports: 'id, startedAt',
  drafts: '',
  settings: '',
})

export async function getSettings(): Promise<Settings> {
  return { ...defaultSettings, ...(await db.settings.get('current')) }
}

export async function saveSettings(change: Partial<Settings>) {
  await db.transaction('rw', db.settings, async () => {
    await db.settings.put({ ...(await getSettings()), ...change }, 'current')
  })
}
