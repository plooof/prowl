import type { FieldMap } from '../../shared/games/index.ts'
import type { Mirror } from '../lib/map.ts'

interface Props {
  map: FieldMap
  mirror: Mirror
  alliance: 'red' | 'blue'
}

export function FieldMapArt({ map, mirror, alliance }: Props) {
  const { width, height } = map
  const flip = `translate(${mirror.x ? width : 0} ${mirror.y ? height : 0}) scale(${mirror.x ? -1 : 1} ${mirror.y ? -1 : 1})`
  return (
    <svg
      className={`field-art ${alliance}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g transform={flip}>
        {map.shapes.map((shape) => (
          <path key={shape.path} className={shape.look} d={shape.path} />
        ))}
      </g>
    </svg>
  )
}
