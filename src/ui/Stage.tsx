import { useEffect, useRef } from 'react'
import { protocolById } from '../sim/protocols'
import { BOX_STEPS, runtime } from '../sim/runtime'
import { useUi } from '../state/store'

function Caption() {
  const keyframe = useUi((s) => s.keyframe)
  const finished = useUi((s) => s.finished)
  const protocolId = useUi((s) => s.protocolId)
  const mode = useUi((s) => s.mode)
  if (!protocolId || !keyframe || mode === 'quiz') return null
  return (
    <div className="caption panel" key={finished ? 'done' : keyframe.t} role="status">
      <h3>{finished ? 'Protocol complete' : keyframe.title}</h3>
      <p>{finished ? 'Read the verdict on the right, or drag the chart to look back over the run.' : keyframe.body}</p>
    </div>
  )
}

const SIDE = 120

/** A dot travels the square: one side per phase of the breath. */
function BoxGuide() {
  const protocolId = useUi((s) => s.protocolId)
  const readout = useUi((s) => s.readout)
  const dot = useRef<SVGCircleElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const protocol = protocolId ? protocolById(protocolId) : undefined
  const active = protocol?.guide === 'box' && runtime.inputs.breathing === 'box'

  useEffect(() => {
    if (!active) return
    return runtime.subscribe(() => {
      const phase = runtime.breathPhase
      const side = Math.floor(phase * 4)
      const f = phase * 4 - side
      // Up the left side (inhale), across the top, down the right, back along the bottom.
      const pts: [number, number][] = [
        [0, SIDE * (1 - f)],
        [SIDE * f, 0],
        [SIDE, SIDE * f],
        [SIDE * (1 - f), SIDE],
      ]
      const [x, y] = pts[side]
      dot.current?.setAttribute('cx', String(x + 10))
      dot.current?.setAttribute('cy', String(y + 10))
      if (label.current) label.current.textContent = BOX_STEPS[side]
      if (count.current) count.current.textContent = String(Math.min(4, Math.floor(f * 4) + 1))
    })
  }, [active])

  if (!active) return null
  return (
    <div className="box-guide panel" aria-live="off">
      <svg width={SIDE + 20} height={SIDE + 20} aria-hidden="true">
        <rect x={10} y={10} width={SIDE} height={SIDE} rx={6} className="box-guide__track" />
        <circle ref={dot} r={8} cx={10} cy={SIDE + 10} className="box-guide__dot" />
      </svg>
      <div className="box-guide__text">
        <span ref={label}>Breathe in</span>
        <span ref={count} className="box-guide__count">
          1
        </span>
      </div>
      <span className="visually-hidden">Heart rate {readout.hr.toFixed(0)}</span>
    </div>
  )
}

function FlowLegend() {
  const view = useUi((s) => s.view)
  if (view !== 'flow') return null
  return (
    <div className="flow-legend panel">
      <span className="flow-legend__item">
        <i className="flow-legend__swatch flow-legend__swatch--more" />
        More blood than at rest
      </span>
      <span className="flow-legend__item">
        <i className="flow-legend__swatch flow-legend__swatch--less" />
        Less blood than at rest
      </span>
    </div>
  )
}

export function StageOverlays() {
  return (
    <>
      <Caption />
      <BoxGuide />
      <FlowLegend />
    </>
  )
}
