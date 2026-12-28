import { createHash, timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { maxUploadReports } from '../shared/api.ts'
import type { UploadResult } from '../shared/api.ts'
import { parseReport } from '../shared/report.ts'
import type { MatchReport } from '../shared/report.ts'
import type { Store } from './store.ts'

const digest = (text: string) => createHash('sha256').update(text).digest()

export function createApp(store: Store, teamKey: string) {
  const app = new Hono()
  const expected = digest(`Bearer ${teamKey}`)

  app.use('/api/*', async (c, next) => {
    if (!timingSafeEqual(digest(c.req.header('Authorization') ?? ''), expected)) {
      return c.json({ error: 'Wrong team key' }, 401)
    }
    await next()
  })

  app.get('/api/reports', (c) => c.json({ reports: store.listReports(c.req.query('event') ?? '') }))

  app.post('/api/reports', bodyLimit({ maxSize: 1024 * 1024 }), async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const input = (body as { reports?: unknown } | null)?.reports
    if (!Array.isArray(input) || input.length > maxUploadReports) {
      return c.json({ error: `Send up to ${maxUploadReports} reports` }, 400)
    }

    // One bad report must not stop the rest of a lead's queue.
    const parsed = input.map(parseReport)
    const good: MatchReport[] = parsed.flatMap((item) => (item.ok ? [item.report] : []))
    const statuses = store.saveReports(good)
    let next = 0
    const results: UploadResult[] = parsed.map((item) =>
      item.ok ? { status: statuses[next++] } : { status: 'rejected', error: item.error },
    )
    return c.json({ results })
  })

  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))
  return app
}
