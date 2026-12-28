import type { GameDefinition } from './types.ts'

/**
 * FRC 2024. Buttons are listed so that Speaker, Amp and Missed keep the same
 * corner of the screen in both phases.
 */
export const crescendo: GameDefinition = {
  season: 2024,
  revision: 1,
  name: 'Crescendo',
  phases: [
    { id: 'auto', label: 'Auto', seconds: 15, graceSeconds: 3 },
    { id: 'teleop', label: 'Teleop', seconds: 135, graceSeconds: 3 },
  ],
  fields: [
    {
      id: 'autoSpeaker',
      label: 'Speaker',
      phase: 'auto',
      kind: 'counter',
      points: 5,
      tone: 'amber',
      spot: { phase: 'auto', x: 1, y: 23, width: 47, height: 28 },
    },
    {
      id: 'autoAmp',
      label: 'Amp',
      phase: 'auto',
      kind: 'counter',
      points: 2,
      tone: 'teal',
      spot: { phase: 'auto', x: 4, y: 1, width: 54, height: 20 },
    },
    {
      id: 'autoLeave',
      label: 'Left start',
      phase: 'auto',
      kind: 'toggle',
      points: 2,
      tone: 'plum',
      spot: { phase: 'auto', x: 52, y: 29, width: 46, height: 42 },
    },
    {
      id: 'autoMissed',
      label: 'Missed',
      phase: 'auto',
      kind: 'counter',
      points: 0,
      tone: 'neutral',
      spot: { phase: 'auto', x: 30, y: 81, width: 68, height: 18 },
    },

    {
      id: 'speaker',
      label: 'Speaker',
      phase: 'teleop',
      kind: 'counter',
      points: 2,
      tone: 'amber',
      spot: { phase: 'teleop', x: 1, y: 23, width: 47, height: 28 },
    },
    {
      id: 'amp',
      label: 'Amp',
      phase: 'teleop',
      kind: 'counter',
      points: 1,
      tone: 'teal',
      spot: { phase: 'teleop', x: 4, y: 1, width: 54, height: 20 },
    },
    {
      id: 'ampedSpeaker',
      label: 'Amplified speaker',
      phase: 'teleop',
      kind: 'counter',
      points: 5,
      tone: 'plum',
      spot: { phase: 'teleop', x: 1, y: 53, width: 47, height: 24 },
    },
    {
      id: 'missed',
      label: 'Missed',
      phase: 'teleop',
      kind: 'counter',
      points: 0,
      tone: 'neutral',
      spot: { phase: 'teleop', x: 30, y: 81, width: 68, height: 18 },
    },

    {
      id: 'stage',
      label: 'Stage',
      phase: 'after',
      kind: 'choice',
      spot: { phase: 'teleop', x: 52, y: 29, width: 46, height: 42 },
      options: [
        { label: 'None', points: 0 },
        { label: 'Parked', points: 1 },
        { label: 'Climbed', points: 3 },
        { label: 'Climbed, spotlit', points: 4 },
      ],
    },
    { id: 'trap', label: 'Trap', phase: 'after', kind: 'counter', points: 5, tone: 'amber' },
    // Harmony points belong to the alliance. Scoring them here would count them
    // once for each robot on the chain, so this only records that it happened.
    { id: 'harmony', label: 'Shared a chain', phase: 'after', kind: 'toggle', points: 0, tone: 'teal' },
  ],
  map: {
    width: 8.27,
    height: 8.21,
    shapes: [
      // Starting zone, wing line, and the center line's half of the notes.
      { look: 'line', path: 'M1.93 0V8.21M5.87 0V8.21M8.25 0V8.21' },
      { look: 'line', path: 'M2.75 1.2h.3M2.75 2.65h.3M2.75 4.1h.3' },
      // Speaker with its subwoofer, the amp, and the other alliance's source.
      { look: 'alliance', path: 'M0 1.6L.95 2.1V3.2L0 3.75ZM1.4 0H2.3V.18H1.4Z' },
      { look: 'solid', path: 'M0 7.1L1.75 8.21H0Z' },
      // Stage. Drawn larger and nearer the center than it is, to sit inside its button.
      { look: 'alliance', path: 'M4.4 4.1L7.95 2.5V5.7Z' },
    ],
  },
  tags: [
    { id: 'fast', label: 'Fast' },
    { id: 'accurate', label: 'Accurate' },
    { id: 'goodDefense', label: 'Good defense' },
    { id: 'defended', label: 'Was defended' },
    { id: 'groundIntake', label: 'Ground intake' },
    { id: 'sourceIntake', label: 'Source intake' },
    { id: 'underStage', label: 'Fits under stage' },
    { id: 'shootsFar', label: 'Shoots from far' },
    { id: 'droppedNotes', label: 'Dropped notes' },
    { id: 'tippy', label: 'Tippy' },
    { id: 'fouls', label: 'Lots of fouls' },
    { id: 'brokeDown', label: 'Broke down' },
    { id: 'noShow', label: 'No show' },
  ],
}
