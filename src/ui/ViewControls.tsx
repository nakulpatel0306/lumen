import { useUi, type Facing, type Layer } from '../state/store'

const SIDES: { side: Facing; label: string }[] = [
  { side: 'front', label: 'Front' },
  { side: 'left', label: 'Left' },
  { side: 'back', label: 'Back' },
  { side: 'right', label: 'Right' },
]

const LAYERS: { layer: Layer; label: string }[] = [
  { layer: 'skin', label: 'Skin' },
  { layer: 'skeleton', label: 'Bones' },
  { layer: 'muscles', label: 'Muscles' },
  { layer: 'organs', label: 'Organs' },
  { layer: 'vessels', label: 'Vessels' },
]

function TurnIcon({ flip }: { flip?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M12.5 5.5A5.5 5.5 0 1 0 13.5 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13.5 2.5v3.5H10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Turn the body, snap to a side, set it spinning, and peel layers off. */
export function ViewControls() {
  const spin = useUi((s) => s.spin)
  const layers = useUi((s) => s.layers)
  const { face, setSpin, toggleLayer } = useUi.getState()

  return (
    <div className="viewbar panel" role="toolbar" aria-label="View">
      <div className="viewbar__group">
        <button className="viewbar__icon" aria-label="Turn left" onClick={() => face('ccw')}>
          <TurnIcon flip />
        </button>
        {SIDES.map((s) => (
          <button key={s.side} onClick={() => face(s.side)}>
            {s.label}
          </button>
        ))}
        <button className="viewbar__icon" aria-label="Turn right" onClick={() => face('cw')}>
          <TurnIcon />
        </button>
        <button aria-pressed={spin} onClick={() => setSpin(!spin)}>
          Spin
        </button>
      </div>
      <span className="viewbar__rule" aria-hidden="true" />
      <div className="viewbar__group" aria-label="Layers">
        {LAYERS.map((l) => (
          <button key={l.layer} aria-pressed={layers[l.layer]} onClick={() => toggleLayer(l.layer)}>
            {l.label}
          </button>
        ))}
      </div>
    </div>
  )
}
