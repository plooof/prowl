import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { encodePackets } from '../../shared/packet.ts'
import { matchName } from '../../shared/report.ts'
import type { StoredReport } from '../lib/db.ts'
import { useWakeLock } from '../lib/device.ts'
import { markHandedOver } from '../lib/reports.ts'

interface Props {
  pending: StoredReport[]
  own: StoredReport[]
  done: () => void
}

export function Handover({ pending, own, done }: Props) {
  useWakeLock()
  // Fixed when opened, so codes don't move while a lead is scanning them.
  const [reports, setReports] = useState(pending)
  const [index, setIndex] = useState(0)
  const packets = encodePackets(reports)
  const packet = packets[index]

  if (!packet) {
    return (
      <div className="handover">
        <h1>{reports.length ? 'All handed over' : 'Nothing to hand over'}</h1>
        <p>Your reports also stay on this device.</p>
        <button type="button" className="primary" onClick={done}>
          Back to reports
        </button>
        {own.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setReports(own)
              setIndex(0)
            }}
          >
            Show codes for all {own.length} again
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="handover">
      <h1>{packets.length > 1 ? `Code ${index + 1} of ${packets.length}` : 'Show this to your lead'}</h1>
      <div className="code">
        <QRCodeSVG
          value={packet.text}
          level="M"
          marginSize={4}
          title="Code with scouting reports"
        />
      </div>
      <p>
        {packet.reports.map((report) => `${matchName(report)} team ${report.team}`).join(', ')}
      </p>
      <button
        type="button"
        className="primary"
        onClick={() => void markHandedOver(packet.reports).then(() => setIndex(index + 1))}
      >
        My lead scanned it
      </button>
      <button type="button" onClick={done}>
        Not yet
      </button>
    </div>
  )
}
