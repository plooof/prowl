import { useLiveQuery } from 'dexie-react-hooks'
import { Suspense, lazy, useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { db, getSettings, saveSettings } from './lib/db.ts'
import type { StoredReport } from './lib/db.ts'
import { editDraft, startDraft } from './lib/draft.ts'
import type { Draft } from './lib/draft.ts'
import { needsHandover, saveScouted } from './lib/reports.ts'
import { startSync, syncNow } from './lib/sync.ts'
import { Finish } from './screens/Finish.tsx'
import { Handover } from './screens/Handover.tsx'
import { Live } from './screens/Live.tsx'
import { Reports } from './screens/Reports.tsx'
import { SettingsScreen } from './screens/Settings.tsx'
import { Setup } from './screens/Setup.tsx'

// The camera library is large, and most scouts never open this screen.
const Scan = lazy(() => import('./screens/Scan.tsx'))

const tabs = [
  { id: 'scout', label: 'Scout' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
] as const

type View = (typeof tabs)[number]['id'] | 'handover' | 'scan'

function App() {
  const [view, setView] = useState<View>('scout')
  const [draft, setDraft] = useState<Draft | null>()
  const [savedMatch, setSavedMatch] = useState<string>()
  const settings = useLiveQuery(getSettings)
  const reports = useLiveQuery(() => db.reports.orderBy('startedAt').reverse().toArray())
  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    void db.drafts.get('current').then((saved) => setDraft(saved ?? null))
    return startSync()
  }, [])

  useEffect(() => {
    if (draft) void db.drafts.put(draft, 'current')
    else if (draft === null) void db.drafts.delete('current')
  }, [draft])

  const stage = draft?.stage
  useEffect(() => {
    // Not returned: newer browsers give a promise, which React would call as cleanup.
    void window.scrollTo(0, 0)
  }, [view, stage])

  if (draft === undefined || !settings || !reports) return null

  const updateDraft = (change: (draft: Draft) => Draft) =>
    setDraft((current) => (current ? change(current) : current))

  if (draft?.stage === 'live') {
    return (
      <Live
        draft={draft}
        layout={settings.layout}
        blueSide={settings.blueSide}
        update={updateDraft}
        discard={() => setDraft(null)}
      />
    )
  }

  if (draft) {
    const { report, editing } = draft
    return (
      <Finish
        draft={draft}
        update={updateDraft}
        close={() => setDraft(null)}
        save={async () => {
          await saveScouted({ ...report, note: report.note.trim() })
          if (!editing) await saveSettings({ matchNumber: report.matchNumber + 1 })
          setSavedMatch(report.team)
          setDraft(null)
          void syncNow()
        }}
      />
    )
  }

  const toHandOver = reports.filter(needsHandover)
  const edit = (report: StoredReport) => setDraft(editDraft(report))

  return (
    <div className="shell">
      <nav className="tabs" aria-label="Main">
        <span className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          prowl
        </span>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={
              view === tab.id || (tab.id === 'reports' && (view === 'handover' || view === 'scan'))
                ? 'page'
                : undefined
            }
            onClick={() => setView(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <main>
        {updateReady && (
          <div className="banner">
            <span>A new version of prowl is ready.</span>
            <button type="button" onClick={() => void updateServiceWorker(true)}>
              Update
            </button>
          </div>
        )}
        {view === 'scout' && (
          <Setup
            // Saving a report moves the match number on, so the form starts over.
            key={settings.matchNumber}
            settings={settings}
            savedTeam={savedMatch}
            toHandOver={toHandOver.length}
            showCodes={() => setView('handover')}
            start={(setup) => {
              setDraft(startDraft(setup, Date.now()))
              const { scout, event, station, matchLevel, matchNumber } = setup
              void saveSettings({ scout, event, station, matchLevel, matchNumber })
            }}
          />
        )}
        {view === 'reports' && (
          <Reports
            reports={reports}
            edit={edit}
            showCodes={() => setView('handover')}
            scan={() => setView('scan')}
          />
        )}
        {view === 'handover' && (
          <Handover
            pending={toHandOver}
            own={reports.filter((report) => report.origin === 'scouted')}
            done={() => setView('reports')}
          />
        )}
        {view === 'scan' && (
          <Suspense fallback={<p>Opening the camera…</p>}>
            <Scan done={() => setView('reports')} />
          </Suspense>
        )}
        {view === 'settings' && <SettingsScreen settings={settings} />}
      </main>
    </div>
  )
}

export default App
