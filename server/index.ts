import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app.ts'
import { Store } from './store.ts'

const dbPath = process.env.PROWL_DB || 'data/prowl.db'
const port = Number(process.env.PORT || 8787)

mkdirSync(dirname(dbPath), { recursive: true })
const app = createApp(new Store(dbPath), { signup: process.env.PROWL_SIGNUP !== 'off' })

app.use(
  '*',
  serveStatic({
    root: './dist',
    onFound: (path, c) => {
      const hashed = /[\\/]assets[\\/]/.test(path)
      c.header('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache')
    },
  }),
)

serve({ fetch: app.fetch, port }, () => console.log(`prowl is on http://localhost:${port}`))
