import { createHash, randomInt } from 'node:crypto'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { maxUploadReports } from '../shared/api.ts'
import type { NewTeam, TeamInfo, UploadResult } from '../shared/api.ts'
import { parseReport, teamPattern } from '../shared/report.ts'
import type { MatchReport } from '../shared/report.ts'
import type { Account, Store } from './store.ts'

/** Enough for real teams, and stops a script from filling the disk. */
const signupsPerDay = 20

export const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

/** Easy to read out loud: no 0, 1, l or o. 80 bits, so it can't be guessed. */
function newKey(): string {
  const letters = '23456789abcdefghijkmnpqrstuvwxyz'
  const group = () => Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')
  return [group(), group(), group(), group()].join('-')
}

export function createApp(store: Store, options: { signup: boolean } = { signup: true }) {
  const app = new Hono<{ Variables: { account: Account } }>()

  app.use('/api/*', bodyLimit({ maxSize: 1024 * 1024 }))

  app.post('/api/teams', async (c) => {
    if (!options.signup) return c.json({ error: 'This server is not taking new teams.' }, 403)
    const body = (await c.req.json().catch(() => null)) as { team?: unknown } | null
    const team = body?.team
    if (typeof team !== 'string' || !teamPattern.test(team)) {
      return c.json({ error: 'Enter a team number, like 254' }, 400)
    }
    if (store.accountsSince(Date.now() - 86_400_000) >= signupsPerDay) {
      return c.json({ error: 'Too many new teams today. Try again tomorrow.' }, 429)
    }
    // Numbers can repeat. We can't check who owns one, and a stranger who takes
    // it first must not be able to lock the real team out.
    const key = newKey()
    store.addAccount(team, hashKey(key))
    return c.json({ team, key } satisfies NewTeam, 201)
  })

  // Everything below belongs to one team, chosen by its key.
  app.use('/api/*', async (c, next) => {
    const key = c.req.header('Authorization')?.match(/^Bearer (.+)$/)?.[1]
    const account = key && store.findAccount(hashKey(key))
    if (!account) return c.json({ error: 'Wrong team key' }, 401)
    c.set('account', account)
    await next()
  })

  app.get('/api/team', (c) => c.json({ team: c.get('account').team } satisfies TeamInfo))

  app.get('/api/reports', (c) =>
    c.json({ reports: store.listReports(c.get('account').id, c.req.query('event') ?? '') }),
  )

  app.post('/api/reports', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const input = (body as { reports?: unknown } | null)?.reports
    if (!Array.isArray(input) || input.length > maxUploadReports) {
      return c.json({ error: `Send up to ${maxUploadReports} reports` }, 400)
    }

    // One bad report must not stop the rest of a lead's queue.
    const parsed = input.map(parseReport)
    const good: MatchReport[] = parsed.flatMap((item) => (item.ok ? [item.report] : []))
    const statuses = store.saveReports(c.get('account').id, good)
    let next = 0
    const results: UploadResult[] = parsed.map((item) =>
      item.ok ? { status: statuses[next++] } : { status: 'rejected', error: item.error },
    )
    return c.json({ results })
  })

  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))
  return app
}
