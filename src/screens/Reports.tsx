import { matchName, scoreReport } from '../../shared/report.ts'
import type { StoredReport } from '../lib/db.ts'
import { gameOf } from '../lib/draft.ts'
import { needsHandover, needsUpload } from '../lib/reports.ts'
import { syncNow, useSyncState } from '../lib/sync.ts'
import type { SyncState } from '../lib/sync.ts'

interface Props {
  reports: StoredReport[]
  edit: (report: StoredReport) => void
  showCodes: () => void
  scan: () => void
}

const syncText: Record<SyncState, string> = {
  idle: '',
  uploading: 'Uploading now.',
  'no-key': 'Add the team key in Settings to upload from this device.',
  'wrong-key': 'The server refused the team key. Check it in Settings.',
  unreachable: "Can't reach the server. prowl keeps trying while it's open.",
}

function status(report: StoredReport): string {
  if (!needsUpload(report)) return 'Uploaded'
  if (report.rejected) return `Refused: ${report.rejected}`
  if (report.origin === 'scanned') return 'Waiting to upload'
  return needsHandover(report) ? 'To hand over' : 'Handed over'
}

export function Reports({ reports, edit, showCodes, scan }: Props) {
  const syncState = useSyncState()
  const toHandOver = reports.filter(needsHandover).length
  const toUpload = reports.filter(needsUpload).length
  // Most scouts never upload, so their work is done once a lead has the reports.
  const leadHasAll =
    syncState === 'no-key' && !toHandOver && reports.every((report) => report.origin === 'scouted')

  let summary = 'Everything is uploaded.'
  if (leadHasAll) summary = 'Your lead has all your reports.'
  else if (toUpload) summary = `${toUpload} not uploaded. ${syncText[syncState]}`

  return (
    <div className="reports">
      <h1>Reports</h1>
      <div className="actions">
        <button type="button" className="primary" onClick={showCodes}>
          {toHandOver ? `Show my code (${toHandOver})` : 'Show my code'}
        </button>
        <button type="button" onClick={scan}>
          Scan a scout's code
        </button>
      </div>

      {reports.length > 0 && (
        <div className="upload">
          <p role="status">{summary}</p>
          {toUpload > 0 && !leadHasAll && (
            <button
              type="button"
              disabled={syncState === 'uploading'}
              onClick={() => void syncNow({ retryRejected: true })}
            >
              Upload now
            </button>
          )}
        </div>
      )}

      {reports.length === 0 && <p>Reports you scout or scan show up here.</p>}
      <ul>
        {reports.map((report) => {
          const game = gameOf(report)
          const tags = game.tags.filter((tag) => report.tags.includes(tag.id))
          const notes = [...tags.map((tag) => tag.label), report.note].filter(Boolean).join(', ')
          return (
            <li key={report.id} className={report.station.slice(0, -1)}>
              <span className="match">{matchName(report)}</span>
              <strong>{report.team}</strong>
              <span className="points">{scoreReport(game, report.values)} pts</span>
              <span className="status">
                {report.origin === 'scanned' && `${report.scout}. `}
                {status(report)}
              </span>
              {report.origin === 'scouted' && (
                <button
                  type="button"
                  className="link"
                  aria-label={`Edit ${matchName(report)} team ${report.team}`}
                  onClick={() => edit(report)}
                >
                  Edit
                </button>
              )}
              {notes && <p>{notes}</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
