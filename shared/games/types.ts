/**
 * A game is plain data. Everything that changes from season to season lives in
 * a GameDefinition: the scouting screens, scoring, QR codes and server
 * validation are all driven by it.
 *
 * QR codes store values by position, not by name. Once a definition has been
 * used at an event, don't reorder, add or remove `fields`, `options` or `tags`:
 * copy it with a higher `revision` and register both in ./index.ts. Labels,
 * colours and the map can change freely.
 */
export interface GameDefinition {
  season: number
  revision: number
  name: string
  /** Timed parts of the match, in order. The live screen moves through them. */
  phases: Phase[]
  fields: Field[]
  /** One-tap notes shown after the match. */
  tags: Tag[]
  /** Leave out until someone has drawn the field. Scouts then only get the grid. */
  map?: FieldMap
}

/**
 * One alliance's half of the field from above, drawn for the blue alliance with
 * its wall on the left. The app mirrors it for red and for the scout's seat, and
 * stretches it to fill the screen.
 */
export interface FieldMap {
  /** Units used by `shapes`. Meters are easiest. */
  width: number
  height: number
  shapes: { path: string; look: 'solid' | 'line' | 'alliance' }[]
}

/** Where a button sits on the map, in percent of the map's width and height. */
export interface Spot {
  /** The phase the button shows in. Needed for fields whose own phase is 'after'. */
  phase: string
  x: number
  y: number
  width: number
  height: number
}

export interface Phase {
  id: string
  label: string
  seconds: number
  /** Extra time before the screen moves on, for scores still in flight. */
  graceSeconds: number
}

/** Button colours. Red and blue are left out: they always mean alliance. */
export type Tone = 'amber' | 'teal' | 'plum' | 'neutral'

interface FieldBase {
  id: string
  label: string
  /** A phase id, or 'after' for things filled in once the match is over. */
  phase: string
  spot?: Spot
}

export interface CounterField extends FieldBase {
  kind: 'counter'
  points: number
  tone: Tone
}

export interface ToggleField extends FieldBase {
  kind: 'toggle'
  points: number
  tone: Tone
}

/** Stored as the index of the chosen option, so the first one is the default. */
export interface ChoiceField extends FieldBase {
  kind: 'choice'
  options: { label: string; points: number }[]
}

export type Field = CounterField | ToggleField | ChoiceField

export interface Tag {
  id: string
  label: string
}
