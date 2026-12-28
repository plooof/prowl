import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { decodePacket } from '../../shared/packet.ts'
import { buzz, useWakeLock } from '../lib/device.ts'
import { saveScanned } from '../lib/reports.ts'
import { syncNow } from '../lib/sync.ts'

const count = (n: number) => `${n} ${n === 1 ? 'report' : 'reports'}`

export default function Scan({ done }: { done: () => void }) {
  useWakeLock()
  const [message, setMessage] = useState<{ good: boolean; text: string }>()
  const [cameraFailed, setCameraFailed] = useState(false)
  const [total, setTotal] = useState(0)
  const [typed, setTyped] = useState('')
  const lastText = useRef('')

  const handle = async (text: string) => {
    try {
      const reports = decodePacket(text)
      const result = await saveScanned(reports)
      const fresh = result.added + result.updated
      buzz(fresh ? 200 : [40, 60, 40])
      setTotal((current) => current + fresh)
      setMessage({
        good: true,
        text: fresh
          ? `Got ${count(fresh)} from ${reports[0].scout}`
          : `Already have ${reports.length === 1 ? 'this report' : 'these reports'} from ${reports[0].scout}`,
      })
      if (fresh) void syncNow()
    } catch (error) {
      buzz([80, 60, 80])
      setMessage({ good: false, text: error instanceof Error ? error.message : 'Could not save' })
    }
  }

  // The camera reports the same code many times a second.
  const onScan = useEffectEvent((text: string) => {
    if (text === lastText.current) return
    lastText.current = text
    void handle(text)
  })

  useEffect(() => {
    let active = true
    const scanner = new Html5Qrcode('camera', {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    })
    const started = scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10 },
        (text) => {
          if (active) onScan(text)
        },
        undefined,
      )
      .then(() => true)
      .catch(() => {
        if (active) setCameraFailed(true)
        return false
      })
    return () => {
      active = false
      void started.then(async (running) => {
        if (running) await scanner.stop()
      })
    }
  }, [])

  return (
    <div className="scan">
      <h1>Scan a scout's code</h1>
      <div className="camera-frame" hidden={cameraFailed}>
        <div id="camera" />
      </div>
      {cameraFailed && (
        <p className="error" role="alert">
          Couldn't open the camera. Allow camera access for prowl in your browser settings, then
          open this screen again. A plugged-in code scanner also works below.
        </p>
      )}
      <p className={`scan-result ${message ? (message.good ? 'good' : 'bad') : ''}`} role="status">
        {message?.text ?? 'Hold the code inside the picture.'}
      </p>
      <details open={cameraFailed}>
        <summary>Use a plugged-in scanner</summary>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void handle(typed)
            setTyped('')
          }}
        >
          <label className="field">
            <span>Click here, then scan</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </form>
      </details>
      <button type="button" className="primary" onClick={done}>
        {total ? `Done, ${count(total)} collected` : 'Done'}
      </button>
    </div>
  )
}
