import { useEffect, useEffectEvent, useState } from 'react'
import { FieldMapArt } from '../components/FieldMapArt.tsx'
import type { Field } from '../../shared/games/index.ts'
import { matchName } from '../../shared/report.ts'
import { buzz, useWakeLock } from '../lib/device.ts'
import { followClock, gameOf, nextPhase, tap, undo } from '../lib/draft.ts'
import type { Draft } from '../lib/draft.ts'
import type { Settings } from '../lib/db.ts'
import { mirrorFor, spotStyle } from '../lib/map.ts'

interface Props {
  draft: Draft
  layout: Settings['layout']
  blueSide: Settings['blueSide']
  update: (change: (draft: Draft) => Draft) => void
  discard: () => void
}

export function Live({ draft, layout, blueSide, update, discard }: Props) {
  useWakeLock()
  const [now, setNow] = useState(() => Date.now())
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const { report } = draft
  const game = gameOf(report)
  const phase = game.phases[draft.phaseIndex]
  const following = game.phases[draft.phaseIndex + 1]
  const map = layout === 'field' ? game.map : undefined
  const mirror = mirrorFor(report.station, blueSide)
  const fields = game.fields.filter((field) =>
    map ? field.spot?.phase === phase.id : field.phase === phase.id && field.kind !== 'choice',
  )
  const last = game.fields.find((field) => field.id === draft.taps.at(-1))

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now())
      update((current) => followClock(current, Date.now()))
    }, 250)
    return () => clearInterval(timer)
  }, [update])

  // A long buzz says the buttons changed, without the scout looking down.
  useEffect(() => {
    if (draft.phaseIndex > 0) buzz(350)
  }, [draft.phaseIndex])

  const press = (field: Field) => {
    buzz(field.kind !== 'choice' && field.points === 0 ? [20, 50, 20] : 40)
    update((current) => tap(current, field))
  }
  const undoLast = () => {
    buzz([20, 40, 20, 40, 20])
    update(undo)
  }

  // On a laptop, number keys score and Backspace undoes.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const field = fields[Number(event.key) - 1]
    if (field) press(field)
    else if (event.key === 'Backspace') undoLast()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const left = Math.min(
    phase.seconds,
    Math.max(0, Math.ceil(phase.seconds - (now - draft.phaseStartedAt) / 1000)),
  )

  return (
    <main className="live">
      <header className={report.station.slice(0, -1)}>
        <div>
          <strong>{report.team}</strong>
          <span>
            {matchName(report)} {report.station.startsWith('red') ? 'Red' : 'Blue'}{' '}
            {report.station.at(-1)}
          </span>
        </div>
        <div className="clock">
          <span>{phase.label}</span>
          <strong role="timer">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </strong>
        </div>
      </header>

      <div
        className={map ? 'pads on-field' : 'pads'}
        data-count={fields.length > 4 ? 'many' : undefined}
      >
        {map && <FieldMapArt map={map} mirror={mirror} alliance={report.station.startsWith('red') ? 'red' : 'blue'} />}
        {fields.map((field, i) => {
          const value = report.values[field.id] ?? 0
          return (
            <button
              key={field.id}
              type="button"
              className={`pad ${field.kind === 'choice' ? 'outline' : field.tone}`}
              style={map && field.spot && spotStyle(field.spot, mirror)}
              aria-pressed={field.kind === 'toggle' ? value === 1 : undefined}
              // Counting on press instead of release keeps taps where a thumb slides.
              onPointerDown={(e) => {
                if (e.button === 0) press(field)
              }}
              onClick={(e) => {
                // Keyboards and screen readers click without a pointer.
                if (e.detail === 0) press(field)
              }}
            >
              <kbd aria-hidden="true">{i + 1}</kbd>
              <span className="pad-label">{field.label}</span>
              <span className={field.kind === 'choice' ? 'pad-choice' : 'pad-value'}>
                {field.kind === 'choice' && field.options[value].label}
                {field.kind === 'toggle' && (value ? 'Yes' : 'No')}
                {field.kind === 'counter' && value}
              </span>
            </button>
          )
        })}
      </div>

      <footer>
        {confirmDiscard ? (
          <>
            <button type="button" onClick={() => setConfirmDiscard(false)}>
              Keep scouting
            </button>
            <button type="button" className="danger" onClick={discard}>
              Discard match
            </button>
          </>
        ) : (
          <>
            <button type="button" className="quiet" onClick={() => setConfirmDiscard(true)}>
              Discard
            </button>
            <button type="button" className="undo" disabled={!last} onClick={undoLast}>
              {last ? `Undo ${last.label.toLowerCase()}` : 'Undo'}
            </button>
            <button type="button" onClick={() => update((current) => nextPhase(current, Date.now()))}>
              {following ? `Go to ${following.label.toLowerCase()}` : 'Finish'}
            </button>
          </>
        )}
      </footer>
    </main>
  )
}
