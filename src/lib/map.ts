import type { CSSProperties } from 'react'
import type { Spot } from '../../shared/games/index.ts'
import type { Station } from '../../shared/report.ts'
import type { Settings } from './db.ts'

export interface Mirror {
  x: boolean
  y: boolean
}

/**
 * Maps are drawn for blue with its wall on the left. Red's half is the mirror
 * image, and the opposite stands see the whole field turned half way round.
 */
export function mirrorFor(station: Station, blueSide: Settings['blueSide']): Mirror {
  const turned = blueSide === 'right'
  return { x: station.startsWith('red') !== turned, y: turned }
}

export function spotStyle(spot: Spot, mirror: Mirror): CSSProperties {
  return {
    left: `${mirror.x ? 100 - spot.x - spot.width : spot.x}%`,
    top: `${mirror.y ? 100 - spot.y - spot.height : spot.y}%`,
    width: `${spot.width}%`,
    height: `${spot.height}%`,
  }
}
