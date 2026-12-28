import { DatabaseSync } from 'node:sqlite'
import type { MatchReport } from '../shared/report.ts'

export type SaveStatus = 'created' | 'updated' | 'duplicate'

/** Append new steps to the end. Never change one that has shipped. */
const migrations = [
  `CREATE TABLE reports (
     id TEXT PRIMARY KEY,
     revision INTEGER NOT NULL,
     season INTEGER NOT NULL,
     event TEXT NOT NULL,
     match_level TEXT NOT NULL,
     match_number INTEGER NOT NULL,
     team TEXT NOT NULL,
     data TEXT NOT NULL,
     received_at INTEGER NOT NULL
   ) STRICT;
   CREATE INDEX reports_by_team ON reports (season, team);
   CREATE INDEX reports_by_match ON reports (event, match_level, match_number);`,
]

export class Store {
  private readonly db: DatabaseSync

  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec('PRAGMA journal_mode = WAL')
    const version = Number(this.db.prepare('PRAGMA user_version').get()?.user_version)
    migrations.slice(version).forEach((step, i) => {
      this.db.exec(`BEGIN; ${step} PRAGMA user_version = ${version + i + 1}; COMMIT;`)
    })
  }

  /** Safe to repeat: only a higher revision replaces what is already stored. */
  saveReports(reports: MatchReport[]): SaveStatus[] {
    const find = this.db.prepare('SELECT revision FROM reports WHERE id = ?')
    const put = this.db.prepare(
      `INSERT OR REPLACE INTO reports
         (id, revision, season, event, match_level, match_number, team, data, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const statuses = reports.map((report): SaveStatus => {
        const stored = find.get(report.id)
        if (stored && Number(stored.revision) >= report.revision) return 'duplicate'
        put.run(
          report.id,
          report.revision,
          report.season,
          report.event,
          report.matchLevel,
          report.matchNumber,
          report.team,
          JSON.stringify(report),
          Date.now(),
        )
        return stored ? 'updated' : 'created'
      })
      this.db.exec('COMMIT')
      return statuses
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  listReports(event: string): MatchReport[] {
    return this.db
      .prepare('SELECT data FROM reports WHERE event = ? ORDER BY match_level, match_number, team')
      .all(event)
      .map((row) => JSON.parse(String(row.data)) as MatchReport)
  }

  close() {
    this.db.close()
  }
}
