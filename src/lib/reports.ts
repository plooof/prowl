import type { MatchReport } from '../../shared/report.ts'
import { db } from './db.ts'
import type { StoredReport } from './db.ts'

/** Saves a report made on this device, keeping its delivery history on an edit. */
export async function saveScouted(report: MatchReport) {
  await db.transaction('rw', db.reports, async () => {
    const existing = await db.reports.get(report.id)
    await db.reports.put({
      ...report,
      origin: 'scouted',
      handedRevision: existing?.handedRevision ?? 0,
      uploadedRevision: existing?.uploadedRevision ?? 0,
    })
  })
}

export interface ScanResult {
  added: number
  updated: number
  known: number
}

/** Stores scanned reports. Scanning the same code again changes nothing. */
export async function saveScanned(reports: MatchReport[]): Promise<ScanResult> {
  const result: ScanResult = { added: 0, updated: 0, known: 0 }
  await db.transaction('rw', db.reports, async () => {
    for (const report of reports) {
      const existing = await db.reports.get(report.id)
      if (existing && existing.revision >= report.revision) {
        result.known++
        continue
      }
      await db.reports.put({
        ...report,
        origin: existing?.origin ?? 'scanned',
        handedRevision: existing?.handedRevision ?? 0,
        uploadedRevision: existing?.uploadedRevision ?? 0,
      })
      if (existing) result.updated++
      else result.added++
    }
  })
  return result
}

export async function markHandedOver(reports: MatchReport[]) {
  await db.transaction('rw', db.reports, async () => {
    for (const { id, revision } of reports) await db.reports.update(id, { handedRevision: revision })
  })
}

export const needsUpload = (report: StoredReport) => report.uploadedRevision < report.revision

export const needsHandover = (report: StoredReport) =>
  report.origin === 'scouted' && needsUpload(report) && report.handedRevision < report.revision

export const wasDelivered = (report: StoredReport) =>
  report.handedRevision > 0 || report.uploadedRevision > 0
