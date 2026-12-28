import { beforeEach, expect, it } from 'vitest'
import { createApp } from '../server/app.ts'
import { Store } from '../server/store.ts'
import type { NewTeam, UploadResult } from '../shared/api.ts'
import type { MatchReport } from '../shared/report.ts'
import { makeReport } from './fixtures.ts'

let app: ReturnType<typeof createApp>
let key: string
beforeEach(async () => {
  app = createApp(new Store(':memory:'))
  key = await signUp()
})

const signUp = async () => {
  const response = await app.request('/api/teams', { method: 'POST', body: '{"team":"254"}' })
  expect(response.status).toBe(201)
  return ((await response.json()) as NewTeam).key
}
const call = (body?: unknown, asKey = key, path = '/api/reports') =>
  app.request(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${asKey}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const statuses = async (...reports: unknown[]) => {
  const body = (await (await call({ reports })).json()) as { results: UploadResult[] }
  return body.results.map((result) => result.status)
}
const stored = async (asKey = key) => {
  const response = await call(undefined, asKey, '/api/reports?event=2024casj')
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

it('keeps every team to its own data, even teams with the same number', async () => {
  const other = await signUp()
  expect(other).not.toBe(key)
  await call({ reports: [makeReport()] })
  expect(await stored(other)).toEqual([])
  // The same report id from another team is a separate report, not an overwrite.
  await call({ reports: [makeReport({ revision: 5, note: 'Theirs' })] }, other)
  expect(await stored()).toEqual([makeReport()])
  expect(await stored(other)).toEqual([makeReport({ revision: 5, note: 'Theirs' })])
})

it('tells a device which team its key is for', async () => {
  const response = await call(undefined, key, '/api/team')
  expect(await response.json()).toEqual({ team: '254' })
})

it('limits sign-ups and lets the host turn them off', async () => {
  const request = (to: typeof app, team = '1') =>
    to.request('/api/teams', { method: 'POST', body: JSON.stringify({ team }) })
  expect((await request(app, 'nope')).status).toBe(400)
  for (let i = 1; i < 20; i++) expect((await request(app)).status).toBe(201)
  expect((await request(app)).status).toBe(429)
  expect((await request(createApp(new Store(':memory:'), { signup: false }))).status).toBe(403)
})
