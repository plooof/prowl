import { DatabaseSync } from 'node:sqlite'
import type { MatchReport } from '../shared/report.ts'

export type SaveStatus = 'created' | 'updated' | 'duplicate'

/** A team that uses prowl. Not to be confused with the teams being scouted. */
export interface Account {
  id: number
  team: string
}

/** Append new steps to the end. Never change one that has shipped. */
const migrations = [
  `CREATE TABLE accounts (
     id INTEGER PRIMARY KEY,
     team TEXT NOT NULL,
     key_hash TEXT NOT NULL UNIQUE,
     created_at INTEGER NOT NULL
   ) STRICT;
   CREATE TABLE reports (
     account_id INTEGER NOT NULL REFERENCES accounts (id),
     id TEXT NOT NULL,
     revision INTEGER NOT NULL,
     season INTEGER NOT NULL,
     event TEXT NOT NULL,
     match_level TEXT NOT NULL,
     match_number INTEGER NOT NULL,
     team TEXT NOT NULL,
     data TEXT NOT NULL,
     received_at INTEGER NOT NULL,
     PRIMARY KEY (account_id, id)
   ) STRICT;
   CREATE INDEX reports_by_team ON reports (account_id, season, team);
   CREATE INDEX reports_by_match ON reports (account_id, event, match_level, match_number);`,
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

  addAccount(team: string, keyHash: string) {
    this.db
      .prepare('INSERT INTO accounts (team, key_hash, created_at) VALUES (?, ?, ?)')
      .run(team, keyHash, Date.now())
  }

  findAccount(keyHash: string): Account | undefined {
    const row = this.db.prepare('SELECT id, team FROM accounts WHERE key_hash = ?').get(keyHash)
    return row && { id: Number(row.id), team: String(row.team) }
  }

  accountsSince(time: number): number {
    const row = this.db.prepare('SELECT count(*) AS n FROM accounts WHERE created_at > ?').get(time)
    return Number(row?.n)
  }

  /** Safe to repeat: only a higher revision replaces what is already stored. */
  saveReports(accountId: number, reports: MatchReport[]): SaveStatus[] {
    const find = this.db.prepare('SELECT revision FROM reports WHERE account_id = ? AND id = ?')
    const put = this.db.prepare(
      `INSERT OR REPLACE INTO reports
         (account_id, id, revision, season, event, match_level, match_number, team, data, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const statuses = reports.map((report): SaveStatus => {
        const stored = find.get(accountId, report.id)
        if (stored && Number(stored.revision) >= report.revision) return 'duplicate'
        put.run(
          accountId,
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

  listReports(accountId: number, event: string): MatchReport[] {
    return this.db
      .prepare(
        `SELECT data FROM reports WHERE account_id = ? AND event = ?
         ORDER BY match_level, match_number, team`,
      )
      .all(accountId, event)
      .map((row) => JSON.parse(String(row.data)) as MatchReport)
  }

  close() {
    this.db.close()
  }
}
