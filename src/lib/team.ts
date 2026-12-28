import type { NewTeam, TeamInfo } from '../../shared/api.ts'

/** Looks a key up and returns a sentence to show. */
export async function checkKey(key: string): Promise<string> {
  try {
    const response = await fetch('/api/team', {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    })
    if (response.status === 401) return 'The server does not know this team key. Check it for typos.'
    if (!response.ok) throw new Error()
    const { team } = (await response.json()) as TeamInfo
    return `This device uploads for team ${team}.`
  } catch {
    return "Couldn't reach the server to check the team key."
  }
}

export async function createTeam(team: string): Promise<NewTeam | { error: string }> {
  try {
    const response = await fetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team }),
      signal: AbortSignal.timeout(20_000),
    })
    return (await response.json()) as NewTeam | { error: string }
  } catch {
    return { error: "Couldn't reach the server. Try again with a connection." }
  }
}
