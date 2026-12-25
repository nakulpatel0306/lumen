import { PROTOCOLS, protocolById, VERDICT_LABEL, type Grade } from '../sim/protocols'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'

export function GradeChip({ grade }: { grade: Grade }) {
  return <span className={`grade grade--${grade}`}>{VERDICT_LABEL[grade]}</span>
}

function PlaybackBar() {
  const protocolId = useUi((s) => s.protocolId)
  const simTime = useUi((s) => s.simTime)
  const playing = useUi((s) => s.playing)
  const finished = useUi((s) => s.finished)
  const protocol = protocolId ? protocolById(protocolId) : undefined
  if (!protocol) return null

  const progress = Math.min(1, simTime / protocol.duration)
  const toggle = () => {
    if (finished) useUi.getState().startProtocol(protocol.id)
    else {
      runtime.playing = !runtime.playing
      useUi.getState().sync()
    }
  }

  return (
    <div className="playback">
      <div className="playback__track" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="playback__fill" style={{ width: `${progress * 100}%` }} />
        {protocol.keyframes.map((k) => (
          <span key={k.t} className="playback__tick" style={{ left: `${(k.t / protocol.duration) * 100}%` }} />
        ))}
      </div>
      <div className="playback__controls">
        <button className="button button--primary" onClick={toggle}>
          {finished ? 'Run again' : playing ? 'Pause' : 'Resume'}
        </button>
        <button className="button" onClick={() => useUi.getState().startProtocol(protocol.id)} disabled={simTime < 1}>
          Restart
        </button>
        <button className="link-button" onClick={() => useUi.getState().startProtocol(null)}>
          Leave
        </button>
      </div>
      {protocol.timeNote && <p className="playback__note">{protocol.timeNote}</p>}
    </div>
  )
}

export function Protocols() {
  const protocolId = useUi((s) => s.protocolId)
  const start = useUi((s) => s.startProtocol)

  return (
    <div className="rail-section">
      <header className="rail-head">
        <h2>Trend check</h2>
        <p>Run what the internet swears by through a working body, then read what the research says.</p>
      </header>
      <PlaybackBar />
      <ul className="protocol-list">
        {PROTOCOLS.map((p) => (
          <li key={p.id}>
            <button className="protocol" aria-current={protocolId === p.id} onClick={() => start(p.id)}>
              <span className="protocol__tag">{p.tag}</span>
              <span className="protocol__name">{p.name}</span>
              <span className="protocol__blurb">{p.blurb}</span>
              <GradeChip grade={p.verdict.grade} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
