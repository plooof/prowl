import { useState } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { Stepper } from '../components/Stepper.tsx'
import type { Field } from '../../shared/games/index.ts'
import { limits, matchName, maxValue, scoreReport } from '../../shared/report.ts'
import { gameOf, setValue } from '../lib/draft.ts'
import type { Draft } from '../lib/draft.ts'

interface Props {
  draft: Draft
  update: (change: (draft: Draft) => Draft) => void
  close: () => void
  save: () => Promise<void>
}

export function Finish({ draft, update, close, save }: Props) {
  const { report } = draft
  const game = gameOf(report)
  const [confirmClose, setConfirmClose] = useState(false)
  const [failed, setFailed] = useState(false)

  const input = (field: Field) => {
    const value = report.values[field.id] ?? 0
    const onChange = (next: number) => update((current) => setValue(current, field, next))
    if (field.kind === 'counter') {
      return <Stepper label={field.label} value={value} min={0} max={maxValue(field)} onChange={onChange} />
    }
    const options =
      field.kind === 'toggle'
        ? [
            { value: 0, label: 'No' },
            { value: 1, label: 'Yes' },
          ]
        : field.options.map((option, i) => ({ value: i, label: option.label }))
    return <Segmented label={field.label} options={options} value={value} onChange={onChange} />
  }

  const section = (id: string, label: string) => (
    <section key={id} className={id === 'after' ? 'after' : 'counts'}>
      <h2>{label}</h2>
      {game.fields
        .filter((field) => field.phase === id)
        .map((field) => (
          <div key={field.id} className={`row ${field.kind}`}>
            <span>{field.label}</span>
            {input(field)}
          </div>
        ))}
    </section>
  )

  const toggleTag = (id: string) =>
    update((current) => {
      const { tags } = current.report
      const next = tags.includes(id) ? tags.filter((tag) => tag !== id) : [...tags, id]
      return { ...current, report: { ...current.report, tags: next } }
    })

  return (
    <main className="finish">
      <header className={report.station.slice(0, -1)}>
        <div>
          <strong>{report.team}</strong>
          <span>{matchName(report)}</span>
        </div>
        <div className="clock">
          <span>Points scored</span>
          <strong>{scoreReport(game, report.values)}</strong>
        </div>
      </header>

      <div className="finish-body">
        {section('after', 'End of match')}

        <section className="notes">
          <h2>Quick notes</h2>
          <div className="tags">
            {game.tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                aria-pressed={report.tags.includes(tag.id)}
                onClick={() => toggleTag(tag.id)}
              >
                {tag.label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Anything else?</span>
            <textarea
              rows={3}
              maxLength={limits.note}
              value={report.note}
              onChange={(e) => {
                const note = e.target.value
                update((current) => ({ ...current, report: { ...current.report, note } }))
              }}
            />
            <small>{limits.note - report.note.length} characters left</small>
          </label>
        </section>

        {game.phases.map((phase) => section(phase.id, phase.label))}
      </div>

      <footer>
        {failed && (
          <p className="error" role="alert">
            Couldn't save. This device may be out of storage. Your entries are still here, so free
            some space and try again.
          </p>
        )}
        {confirmClose ? (
          <>
            <button type="button" onClick={() => setConfirmClose(false)}>
              Keep it
            </button>
            <button type="button" className="danger" onClick={close}>
              {draft.editing ? 'Drop changes' : 'Discard match'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="quiet" onClick={() => setConfirmClose(true)}>
              {draft.editing ? 'Cancel' : 'Discard'}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setFailed(false)
                save().catch(() => setFailed(true))
              }}
            >
              Save report
            </button>
          </>
        )}
      </footer>
    </main>
  )
}
