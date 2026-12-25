import { useRef } from 'react'
import { useUi, type Mode } from '../state/store'
import { ProfileDialog } from './ProfileDialog'

const MODES: { id: Mode; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'clinical', label: 'Clinical' },
  { id: 'protocols', label: 'Labs' },
  { id: 'quiz', label: 'Quiz' },
]

export function Header() {
  const mode = useUi((s) => s.mode)
  const view = useUi((s) => s.view)
  const tab = useUi((s) => s.tab)
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true" />
        <span className="brand__name">Lumen</span>
        <span className="brand__tag">Interactive physiology</span>
      </div>
      <nav className="modes" aria-label="Mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            aria-current={mode === m.id ? 'page' : undefined}
            onClick={() => {
              const ui = useUi.getState()
              ui.setMode(m.id)
              ui.select(null)
              if (m.id !== 'clinical') ui.selectCondition(null)
              if (m.id !== 'protocols' && ui.protocolId) ui.startProtocol(null)
            }}
          >
            {m.label}
          </button>
        ))}
      </nav>
      <div className="topbar__end">
        <div className="segmented segmented--small" role="radiogroup" aria-label="View">
          <button role="radio" aria-checked={view === 'tissue'} onClick={() => useUi.getState().setView('tissue')}>
            Anatomy
          </button>
          <button role="radio" aria-checked={view === 'flow'} onClick={() => useUi.getState().setView('flow')}>
            Blood flow
          </button>
        </div>
        <button className="button" onClick={() => dialog.current?.showModal()}>
          Patient
        </button>
        <button
          className="button"
          aria-pressed={tab === 'tutor'}
          onClick={() => useUi.getState().setTab(tab === 'tutor' ? 'details' : 'tutor')}
        >
          Tutor
        </button>
      </div>
      <ProfileDialog ref={dialog} />
    </header>
  )
}
