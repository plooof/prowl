import { crescendo } from './crescendo.ts'
import type { GameDefinition } from './types.ts'

export type * from './types.ts'

/** Keep every revision that has been used, so older reports stay readable. */
const games: GameDefinition[] = [crescendo]

/** The game new reports are scouted with. */
export const currentGame = crescendo

export function findGame(season: number, revision: number): GameDefinition | undefined {
  return games.find((game) => game.season === season && game.revision === revision)
}
