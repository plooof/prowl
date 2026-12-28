import { useState } from 'react'
import type { FormEvent } from 'react'
import { limits } from '../../shared/report.ts'
import { saveSettings } from '../lib/db.ts'
import type { Settings } from '../lib/db.ts'
import { syncNow } from '../lib/sync.ts'

export function SettingsScreen({ settings }: { settings: Settings }) {
  const [scout, setScout] = useState(settings.scout)
  const [event, setEvent] = useState(settings.event)
  const [teamKey, setTeamKey] = useState(settings.teamKey)
  const [saved, setSaved] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    await saveSettings({ scout: scout.trim(), event, teamKey: teamKey.trim() })
    setSaved(true)
    void syncNow({ retryRejected: true })
  }

  return (
    <form className="settings" onSubmit={submit} onChange={() => setSaved(false)}>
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
          type="password"
          autoComplete="off"
          value={teamKey}
          onChange={(e) => setTeamKey(e.target.value.replace(/[^\x21-\x7e]/g, ''))}
        />
        <small>
          Only needed on devices that upload to the server. Scouts can leave it empty and show
          their code to a lead.
        </small>
      </label>
      <button type="submit" className="primary">
        Save settings
      </button>
      <p role="status">{saved && 'Saved.'}</p>

      <h2>Before the event</h2>
      <p>
        Open prowl once with a connection, then add it to your home screen from the browser menu.
        After that it opens and saves without one.
      </p>
    </form>
  )
}
