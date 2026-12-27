import type { OrganId } from './body/organs'
import { Scene } from './scene/Scene'
import { useQuiz } from './state/quiz'
import { useUi } from './state/store'
import { DetailPanel } from './ui/DetailPanel'
import { Header } from './ui/Header'
import { Alerts, Monitor } from './ui/Monitor'
import { Protocols } from './ui/Protocols'
import { Clinical } from './ui/Clinical'
import { Quiz } from './ui/Quiz'
import { Explore } from './ui/Sandbox'
import { StageOverlays } from './ui/Stage'
import { Tutor } from './ui/Tutor'
import { ViewControls } from './ui/ViewControls'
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
  const selected = useUi((s) => s.selected)
  const protocolId = useUi((s) => s.protocolId)
  // The right panel stays out of the way until there's something to read in it.
  const condition = useUi((s) => s.condition)
  const structure = useUi((s) => s.brainRegion ?? s.framePart)
  const sideOpen = selected !== null || condition !== null || structure !== null || tab === 'tutor' || (mode === 'protocols' && protocolId !== null)
  const closeSide = () => {
    const ui = useUi.getState()
    ui.select(null)
    ui.selectCondition(null)
    ui.selectBrain(null)
    ui.selectFrame(null)
    setTab('details')
  }

  return (
    <div className={sideOpen ? 'app app--side' : 'app'}>
      <Header />
      <aside className="rail panel" aria-label="Controls">
        {mode === 'explore' && <Explore />}
        {mode === 'clinical' && <Clinical />}
        {mode === 'protocols' && <Protocols />}
        {mode === 'quiz' && <Quiz />}
      </aside>
      <main className="stage">
        <Scene onPick={pick} />
        <StageOverlays />
        <ViewControls />
        <Alerts />
        <p className="stage__hint">Drag to rotate, scroll to zoom. Click an organ, or hover a vessel to name it.</p>
      </main>
      <aside className="side panel" aria-label="Details and tutor" hidden={!sideOpen}>
        <div className="side__tabs" role="tablist">
          <button role="tab" id="tab-details" aria-selected={tab === 'details'} aria-controls="panel-details" onClick={() => setTab('details')}>
            Details
          </button>
          <button role="tab" id="tab-tutor" aria-selected={tab === 'tutor'} aria-controls="panel-tutor" onClick={() => setTab('tutor')}>
            Tutor
          </button>
          {(selected || condition || structure || tab === 'tutor') && (
            <button className="side__close" aria-label="Close panel" onClick={closeSide}>
              ×
            </button>
          )}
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
