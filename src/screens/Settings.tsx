import { useState } from 'react'
import type { FormEvent } from 'react'
import { limits, teamPattern } from '../../shared/report.ts'
import { saveSettings } from '../lib/db.ts'
import type { Settings } from '../lib/db.ts'
import { syncNow } from '../lib/sync.ts'
import { checkKey, createTeam } from '../lib/team.ts'

export function SettingsScreen({ settings }: { settings: Settings }) {
  const [scout, setScout] = useState(settings.scout)
  const [event, setEvent] = useState(settings.event)
  const [teamKey, setTeamKey] = useState(settings.teamKey)
  const [showKey, setShowKey] = useState(false)
  const [message, setMessage] = useState('')
  const [newTeam, setNewTeam] = useState('')
  const [signupMessage, setSignupMessage] = useState('')
  const [creating, setCreating] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    await saveSettings({ scout: scout.trim(), event, teamKey })
    void syncNow({ retryRejected: true })
    setMessage('Saved.')
    // Find a mistyped key now, not at the venue.
    if (teamKey) setMessage(`Saved. ${await checkKey(teamKey)}`)
  }

  const signUp = async (e: FormEvent) => {
    e.preventDefault()
    if (!teamPattern.test(newTeam)) {
      setSignupMessage('Enter a team number, like 254')
      return
    }
    setCreating(true)
    const result = await createTeam(newTeam)
    setCreating(false)
    if ('error' in result) {
      setSignupMessage(result.error)
      return
    }
    await saveSettings({ teamKey: result.key })
    setTeamKey(result.key)
    setShowKey(true)
    setMessage(`Team ${result.team} is set up. Write this key down and give it to your other leads.`)
    void syncNow({ retryRejected: true })
  }

  return (
    <div className="settings">
      <form onSubmit={submit} onChange={() => setMessage('')}>
        <h1>Settings</h1>
        <label className="field">
          <span>Your name</span>
          <input value={scout} maxLength={limits.scout} onChange={(e) => setScout(e.target.value)} />
        </label>
        <label className="field">
          <span>Event code</span>
          <input
            value={event}
            maxLength={16}
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => setEvent(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
          />
        </label>
        <label className="field">
          <span>Team key</span>
          <input
            type={showKey ? 'text' : 'password'}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={teamKey}
            onChange={(e) => setTeamKey(e.target.value.toLowerCase().replace(/[^0-9a-z-]/g, ''))}
          />
          <small>
            Only needed on devices that upload to the server. Scouts can leave it empty and show
            their code to a lead.
          </small>
        </label>
        {teamKey && (
          <button type="button" className="link" onClick={() => setShowKey(!showKey)}>
            {showKey ? 'Hide team key' : 'Show team key'}
          </button>
        )}
        <button type="submit" className="primary">
          Save settings
        </button>
        <p role="status">{message}</p>
      </form>

      {!settings.teamKey && (
        <form onSubmit={signUp} noValidate>
          <h2>Set up a new team</h2>
          <p>One lead does this once. Each team only sees its own reports.</p>
          <label className="field">
            <span>Your team number</span>
            <input
              value={newTeam}
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              onChange={(e) => {
                setNewTeam(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ''))
                setSignupMessage('')
              }}
            />
          </label>
          <button type="submit" disabled={creating}>
            Get a team key
          </button>
          <p role="status" className="error">
            {signupMessage}
          </p>
        </form>
      )}

      <section>
        <h2>Before the event</h2>
        <p>
          Open prowl once with a connection, then add it to your home screen from the browser menu.
          After that it opens and saves without one.
        </p>
      </section>
    </div>
  )
}
