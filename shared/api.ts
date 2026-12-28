export const maxUploadReports = 100

/** The FRC team that a key belongs to. */
export interface TeamInfo {
  team: string
}

/** Sent once, when a team signs up. The server only keeps a hash of the key. */
export interface NewTeam extends TeamInfo {
  key: string
}

/** One per report sent, in the same order. */
export interface UploadResult {
  status: 'created' | 'updated' | 'duplicate' | 'rejected'
  error?: string
}
