import { beforeEach, expect, it } from 'vitest'
import { createApp } from '../server/app.ts'
import { Store } from '../server/store.ts'
import type { UploadResult } from '../shared/api.ts'
import type { MatchReport } from '../shared/report.ts'
import { makeReport } from './fixtures.ts'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp(new Store(':memory:'), 'secret')
})

const call = (body?: unknown, key = 'secret', path = '/api/reports') =>
  app.request(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const statuses = async (...reports: unknown[]) => {
  const body = (await (await call({ reports })).json()) as { results: UploadResult[] }
  return body.results.map((result) => result.status)
}
const stored = async () => {
  const response = await call(undefined, 'secret', '/api/reports?event=2024casj')
  return ((await response.json()) as { reports: MatchReport[] }).reports
}

it('needs the team key', async () => {
  expect((await call({ reports: [] }, 'wrong')).status).toBe(401)
  expect((await app.request('/api/reports')).status).toBe(401)
})

it('ignores repeats and keeps the newest revision', async () => {
  const first = makeReport()
  const edited = makeReport({ revision: 2, note: 'Fixed' })
  expect(await statuses(first, first)).toEqual(['created', 'duplicate'])
  expect(await statuses(edited)).toEqual(['updated'])
  expect(await statuses(first)).toEqual(['duplicate'])
  expect(await stored()).toEqual([edited])
})

it('keeps good reports when one is bad', async () => {
  expect(await statuses(makeReport({ team: 'x' }), makeReport(), null)).toEqual([
    'rejected',
    'created',
    'rejected',
  ])
  expect(await stored()).toHaveLength(1)
})

it('refuses a body that is not a list of reports', async () => {
  expect((await call({})).status).toBe(400)
  expect((await call({ reports: Array(101).fill(makeReport()) })).status).toBe(400)
})
