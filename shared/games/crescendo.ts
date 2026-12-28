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
    { id: 'autoSpeaker', label: 'Speaker', phase: 'auto', kind: 'counter', points: 5, tone: 'amber' },
    { id: 'autoAmp', label: 'Amp', phase: 'auto', kind: 'counter', points: 2, tone: 'teal' },
    { id: 'autoLeave', label: 'Left start', phase: 'auto', kind: 'toggle', points: 2, tone: 'plum' },
    { id: 'autoMissed', label: 'Missed', phase: 'auto', kind: 'counter', points: 0, tone: 'neutral' },

    { id: 'speaker', label: 'Speaker', phase: 'teleop', kind: 'counter', points: 2, tone: 'amber' },
    { id: 'amp', label: 'Amp', phase: 'teleop', kind: 'counter', points: 1, tone: 'teal' },
    { id: 'ampedSpeaker', label: 'Amplified speaker', phase: 'teleop', kind: 'counter', points: 5, tone: 'plum' },
    { id: 'missed', label: 'Missed', phase: 'teleop', kind: 'counter', points: 0, tone: 'neutral' },

    {
      id: 'stage',
      label: 'Stage',
      phase: 'after',
      kind: 'choice',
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
