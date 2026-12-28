import { useState } from 'react'
import type { FormEvent } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { currentGame } from '../../shared/games/index.ts'
import { eventPattern, limits, stations, teamPattern } from '../../shared/report.ts'
import type { MatchReport } from '../../shared/report.ts'
import { saveSettings } from '../lib/db.ts'
import type { Settings } from '../lib/db.ts'

type MatchSetup = Pick<
  MatchReport,
  'event' | 'matchLevel' | 'matchNumber' | 'team' | 'station' | 'scout'
>

const levels = [
  { value: 'practice', label: 'Practice' },
  { value: 'qual', label: 'Qualification' },
  { value: 'playoff', label: 'Playoff' },
] as const

const layouts = [
  { value: 'grid', label: 'Big buttons' },
  { value: 'field', label: 'On the field' },
] as const

const sides = [
  { value: 'left', label: 'Blue on my left' },
  { value: 'right', label: 'Blue on my right' },
] as const

interface Props {
  settings: Settings
  savedTeam?: string
  toHandOver: number
  showCodes: () => void
  start: (setup: MatchSetup) => void
}

export function Setup({ settings, savedTeam, toHandOver, showCodes, start }: Props) {
  const [form, setForm] = useState({
    scout: settings.scout,
    event: settings.event,
    matchLevel: settings.matchLevel,
    matchNumber: settings.matchNumber,
    station: settings.station,
    team: '',
  })
  const [showWho, setShowWho] = useState(!settings.scout || !settings.event)
  const [tried, setTried] = useState(false)
  const change = (part: Partial<typeof form>) => setForm((current) => ({ ...current, ...part }))

  const errors = {
    scout: form.scout.trim() ? '' : 'Enter your name',
    event: eventPattern.test(form.event) ? '' : 'Enter the event code, like 2024casj',
    team: teamPattern.test(form.team) ? '' : 'Enter a team number, like 254',
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setTried(true)
    if (errors.scout || errors.event) setShowWho(true)
    if (Object.values(errors).some(Boolean)) return
    start({ ...form, scout: form.scout.trim() })
  }

  return (
    <form className="setup" onSubmit={submit} noValidate>
      {(savedTeam || toHandOver > 0) && (
        <div className="banner" role="status">
          <span>
            {savedTeam && `Saved team ${savedTeam}. `}
            {toHandOver > 0 &&
              `${toHandOver} ${toHandOver === 1 ? 'report' : 'reports'} to hand over.`}
          </span>
          {toHandOver > 0 && (
            <button type="button" onClick={showCodes}>
              Show code
            </button>
          )}
        </div>
      )}

      <h1>Next match</h1>

      <label className="field team">
        <span>Team to follow</span>
        <input
          value={form.team}
          onChange={(e) => change({ team: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '') })}
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          aria-invalid={tried && !!errors.team}
          aria-describedby="team-error"
        />
        <small id="team-error" className="error">
          {tried && errors.team}
        </small>
      </label>

      <fieldset className="field">
        <legend>Robot position</legend>
        <div className="stations">
          {stations.map((station) => (
            <button
              key={station}
              type="button"
              className={station.slice(0, -1)}
              aria-pressed={form.station === station}
              onClick={() => change({ station })}
            >
              {station.startsWith('red') ? 'Red' : 'Blue'} {station.at(-1)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <span id="match-label">Match</span>
        <Stepper
          label="Match number"
          value={form.matchNumber}
          min={1}
          max={limits.matchNumber}
          onChange={(matchNumber) => change({ matchNumber })}
        />
        <Segmented
          label="Match type"
          options={levels}
          value={form.matchLevel}
          onChange={(matchLevel) => change({ matchLevel })}
        />
      </div>

      {currentGame.map && (
        <div className="field layout">
          <span>Scoring buttons</span>
          <Segmented
            label="Scoring buttons"
            options={layouts}
            value={settings.layout}
            onChange={(layout) => void saveSettings({ layout })}
          />
          {settings.layout === 'field' && (
            <Segmented
              label="Where you sit"
              options={sides}
              value={settings.blueSide}
              onChange={(blueSide) => void saveSettings({ blueSide })}
            />
          )}
        </div>
      )}

      {showWho ? (
        <div className="who-fields">
          <label className="field">
            <span>Your name</span>
            <input
              value={form.scout}
              onChange={(e) => change({ scout: e.target.value })}
              maxLength={limits.scout}
              autoComplete="given-name"
              aria-invalid={tried && !!errors.scout}
              aria-describedby="scout-error"
            />
            <small id="scout-error" className="error">
              {tried && errors.scout}
            </small>
          </label>
          <label className="field">
            <span>Event code</span>
            <input
              value={form.event}
              onChange={(e) =>
                change({ event: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })
              }
              maxLength={16}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={tried && !!errors.event}
              aria-describedby="event-error"
            />
            <small id="event-error" className="error">
              {tried && errors.event}
            </small>
          </label>
        </div>
      ) : (
        <p className="who">
          {form.scout} at {form.event}, {currentGame.name}
          <button type="button" className="link" onClick={() => setShowWho(true)}>
            Change
          </button>
        </p>
      )}

      <button type="submit" className="primary start">
        Start match
      </button>
    </form>
  )
}
