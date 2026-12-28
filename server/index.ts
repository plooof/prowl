import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app.ts'
import { Store } from './store.ts'

const teamKey = process.env.PROWL_KEY
if (!teamKey) {
  console.error('Set PROWL_KEY first. Copy .env.example to .env and choose a key.')
  process.exit(1)
}
const dbPath = process.env.PROWL_DB || 'data/prowl.db'
const port = Number(process.env.PORT || 8787)

mkdirSync(dirname(dbPath), { recursive: true })
const app = createApp(new Store(dbPath), teamKey)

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
