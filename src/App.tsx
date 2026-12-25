import type { OrganId } from './body/organs'
import { Scene } from './scene/Scene'
import { useQuiz } from './state/quiz'
import { useUi } from './state/store'
import { DetailPanel } from './ui/DetailPanel'
import { Header } from './ui/Header'
import { Monitor } from './ui/Monitor'
import { Protocols } from './ui/Protocols'
import { Quiz } from './ui/Quiz'
import { Sandbox } from './ui/Sandbox'
import { StageOverlays } from './ui/Stage'
import { Tutor } from './ui/Tutor'
import { useRuntimeLoop } from './useRuntimeLoop'

function pick(id: OrganId) {
  const ui = useUi.getState()
  if (ui.mode === 'quiz') {
    useQuiz.getState().answerOrgan(id)
    return
  }
  ui.select(ui.selected === id ? null : id)
  ui.setTab('details')
}

export default function App() {
  useRuntimeLoop()
  const mode = useUi((s) => s.mode)
  const tab = useUi((s) => s.tab)
  const setTab = useUi((s) => s.setTab)
  const ask = useUi((s) => s.ask)

  return (
    <div className="app">
      <Header />
      <aside className="rail panel" aria-label="Controls">
        {mode === 'explore' && <Sandbox />}
        {mode === 'protocols' && <Protocols />}
        {mode === 'quiz' && <Quiz />}
      </aside>
      <main className="stage">
        <Scene onPick={pick} />
        <StageOverlays />
        <p className="stage__hint">Drag to rotate. Scroll to zoom. Click an organ.</p>
      </main>
      <aside className="side panel" aria-label="Details and tutor">
        <div className="side__tabs" role="tablist">
          <button role="tab" id="tab-details" aria-selected={tab === 'details'} aria-controls="panel-details" onClick={() => setTab('details')}>
            Details
          </button>
          <button role="tab" id="tab-tutor" aria-selected={tab === 'tutor'} aria-controls="panel-tutor" onClick={() => setTab('tutor')}>
            Tutor
          </button>
        </div>
        <div className="side__panel" id="panel-details" role="tabpanel" aria-labelledby="tab-details" hidden={tab !== 'details'}>
          <DetailPanel onAsk={ask} />
        </div>
        <div className="side__panel side__panel--tutor" id="panel-tutor" role="tabpanel" aria-labelledby="tab-tutor" hidden={tab !== 'tutor'}>
          <Tutor />
        </div>
      </aside>
      <Monitor />
    </div>
  )
}
