import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, hashKey } from '../server/app.ts'
import { Store } from '../server/store.ts'
import { db, saveSettings } from '../src/lib/db.ts'
import { markHandedOver, needsHandover, needsUpload, saveScanned, saveScouted } from '../src/lib/reports.ts'
import { syncNow } from '../src/lib/sync.ts'
import { makeReport, makeReports } from './fixtures.ts'

let store: Store
let online: boolean

beforeEach(async () => {
  await Promise.all([db.reports.clear(), db.settings.clear()])
  await saveSettings({ teamKey: 'secret' })
  store = new Store(':memory:')
  store.addAccount('254', hashKey('secret'))
  online = true
  const app = createApp(store)
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (!online) throw new TypeError('Failed to fetch')
    return app.request(path, init)
  })
})
afterEach(() => vi.unstubAllGlobals())

const waiting = async () => (await db.reports.toArray()).filter(needsUpload).length

it('counts a code scanned twice only once', async () => {
  const reports = makeReports(3)
  expect(await saveScanned(reports)).toEqual({ added: 3, updated: 0, known: 0 })
  expect(await saveScanned(reports)).toEqual({ added: 0, updated: 0, known: 3 })
  expect(await saveScanned([{ ...reports[0], revision: 2 }])).toEqual({ added: 0, updated: 1, known: 0 })
  expect(await db.reports.count()).toBe(3)
})

it('holds scans while offline and uploads them later, in more than one batch', async () => {
  online = false
  await saveScanned(makeReports(120))
  await syncNow()
  expect(await waiting()).toBe(120)
  online = true
  await syncNow()
  expect(await waiting()).toBe(0)
  expect(store.listReports(1, '2024casj')).toHaveLength(120)
})

it('hands over and uploads a report again after an edit', async () => {
  await saveScouted(makeReport())
  await markHandedOver([makeReport()])
  await syncNow()
  expect(needsHandover((await db.reports.toArray())[0])).toBe(false)

  await saveScouted(makeReport({ revision: 2, note: 'Edited' }))
  expect(needsHandover((await db.reports.toArray())[0])).toBe(true)
  await syncNow()
  expect(store.listReports(1, '2024casj')).toEqual([makeReport({ revision: 2, note: 'Edited' })])
})

it('shows why a report was refused without blocking the others', async () => {
  await saveScanned(makeReports(2))
  await db.reports.update('0000000000000001', { team: 'bad' })
  await syncNow()
  expect(await waiting()).toBe(1)
  expect((await db.reports.get('0000000000000001'))?.rejected).toBeTruthy()
})
