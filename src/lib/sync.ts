import { useSyncExternalStore } from 'react'
import { maxUploadReports } from '../../shared/api.ts'
import type { UploadResult } from '../../shared/api.ts'
import { parseReport } from '../../shared/report.ts'
import { db, getSettings } from './db.ts'
import { needsUpload } from './reports.ts'

export type SyncState = 'idle' | 'uploading' | 'no-key' | 'wrong-key' | 'unreachable'

let state: SyncState = 'idle'
const listeners = new Set<() => void>()

function setState(next: SyncState) {
  state = next
  listeners.forEach((listener) => listener())
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}

/** Sends everything the server hasn't confirmed. Ends in the state to show. */
async function upload(retryRejected: boolean): Promise<SyncState> {
  const attempted = new Set<string>()
  for (;;) {
    const batch = await db.reports
      .filter((r) => needsUpload(r) && !attempted.has(r.id) && (retryRejected || !r.rejected))
      .limit(maxUploadReports)
      .toArray()
    if (batch.length === 0) return 'idle'
    batch.forEach((report) => attempted.add(report.id))

    const { teamKey } = await getSettings()
    if (!teamKey) return 'no-key'
    setState('uploading')

    let results: UploadResult[]
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teamKey}` },
        // parseReport drops the fields that only matter on this device.
        body: JSON.stringify({
          reports: batch.map((row) => {
            const parsed = parseReport(row)
            return parsed.ok ? parsed.report : null
          }),
        }),
        signal: AbortSignal.timeout(20_000),
      })
      if (response.status === 401) return 'wrong-key'
      // Venue Wi-Fi often answers every request with its own sign-in page.
      if (!response.ok) return 'unreachable'
      const body = (await response.json()) as { results?: UploadResult[] }
      if (!body.results || body.results.length !== batch.length) return 'unreachable'
      results = body.results
    } catch {
      return 'unreachable'
    }

    await db.transaction('rw', db.reports, async () => {
      for (const [i, { id, revision }] of batch.entries()) {
        const { status, error } = results[i]
        if (status !== 'rejected') {
          await db.reports.update(id, { uploadedRevision: revision, rejected: undefined })
        } else if ((await db.reports.get(id))?.revision === revision) {
          await db.reports.update(id, { rejected: error ?? 'Refused by the server' })
        }
      }
    })
  }
}

let running: Promise<void> | null = null
let again = false

/** Safe to call at any time. A call made during an upload runs another after it. */
export function syncNow(options: { retryRejected?: boolean } = {}): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      let retry = options.retryRejected ?? false
      do {
        again = false
        setState(await upload(retry))
        retry = false
      } while (again)
    } finally {
      running = null
    }
  })()
  return running
}

/** Uploads whenever a connection might have come back. */
export function startSync(): () => void {
  const run = () => void syncNow()
  const onVisible = () => {
    if (document.visibilityState === 'visible') run()
  }
  run()
  const timer = setInterval(run, 60_000)
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    clearInterval(timer)
    window.removeEventListener('online', run)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
