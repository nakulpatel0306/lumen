import { useState } from 'react'
import type { Protocol } from '../sim/protocols'
import { runtime, type TracePoint } from '../sim/runtime'
import { useUi } from '../state/store'

export type Series = Exclude<keyof TracePoint, 't'>

const SERIES: Record<Series, { label: string; unit: string; digits: number }> = {
  hr: { label: 'Heart rate', unit: 'bpm', digits: 0 },
  spo2: { label: 'Oxygen saturation', unit: '%', digits: 0 },
  sbp: { label: 'Systolic pressure', unit: 'mmHg', digits: 0 },
  coreTemp: { label: 'Core temperature', unit: '°C', digits: 2 },
  rr: { label: 'Breathing rate', unit: '/min', digits: 0 },
  lactate: { label: 'Lactate', unit: 'mmol/L', digits: 1 },
  bac: { label: 'Blood alcohol', unit: 'g/dL', digits: 3 },
  caffeine: { label: 'Caffeine', unit: 'mg/L', digits: 1 },
  paco2: { label: 'Arterial CO₂', unit: 'mmHg', digits: 0 },
}

const W = 340
const H = 132
const PAD = { top: 10, right: 8, bottom: 20, left: 34 }

function niceRange(values: number[]): [number, number] {
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  if (hi - lo < 1e-6) {
    lo -= 1
    hi += 1
  }
  const pad = (hi - lo) * 0.12
  return [lo - pad, hi + pad]
}

function timeLabel(seconds: number, duration: number) {
  if (duration >= 3 * 3600) return `${(seconds / 3600).toFixed(0)} h`
  if (duration >= 600) return `${Math.round(seconds / 60)} min`
  return `${Math.round(seconds)} s`
}

/** One measure over the protocol's run, with keyframes marked along the time axis. */
export function TraceChart({ protocol, series }: { protocol: Protocol; series: Series[] }) {
  useUi((s) => s.simTime)
  const [active, setActive] = useState<Series>(series[0])
  const [hover, setHover] = useState<number | null>(null)
  const spec = SERIES[active]
  const points = runtime.trace
  const values = points.map((p) => p[active])
  const [lo, hi] = niceRange(values.length ? values : [0, 1])

  const x = (t: number) => PAD.left + (t / protocol.duration) * (W - PAD.left - PAD.right)
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[active]).toFixed(1)}`).join('')
  const hovered = hover !== null ? points[hover] : null

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const t = ((e.clientX - rect.left) / rect.width) * protocol.duration
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(p.t - t) < Math.abs(points[best].t - t)) best = i
    })
    setHover(points.length ? best : null)
  }

  const ticks = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15]

  return (
    <figure className="trace">
      <div className="trace__tabs" role="tablist" aria-label="Measure to chart">
        {series.map((s) => (
          <button key={s} role="tab" aria-selected={s === active} onClick={() => setActive(s)}>
            {SERIES[s].label}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="trace__svg" role="img" aria-label={`${spec.label} over the protocol`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="trace__grid" />
            <text x={PAD.left - 6} y={y(v) + 3} className="trace__axis" textAnchor="end">
              {v.toFixed(spec.digits > 1 ? spec.digits - 1 : spec.digits)}
            </text>
          </g>
        ))}
        {protocol.keyframes.slice(1).map((k) => (
          <line key={k.t} x1={x(k.t)} x2={x(k.t)} y1={PAD.top} y2={H - PAD.bottom} className="trace__event" />
        ))}
        <text x={PAD.left} y={H - 5} className="trace__axis">
          0
        </text>
        <text x={W - PAD.right} y={H - 5} className="trace__axis" textAnchor="end">
          {timeLabel(protocol.duration, protocol.duration)}
        </text>
        <path d={path} className="trace__line" />
        {points.length > 0 && <circle cx={x(points.at(-1)!.t)} cy={y(points.at(-1)![active])} r={4} className="trace__now" />}
        {hovered && (
          <g>
            <line x1={x(hovered.t)} x2={x(hovered.t)} y1={PAD.top} y2={H - PAD.bottom} className="trace__cross" />
            <circle cx={x(hovered.t)} cy={y(hovered[active])} r={4.5} className="trace__dot" />
          </g>
        )}
        <rect
          x={PAD.left}
          y={0}
          width={W - PAD.left - PAD.right}
          height={H}
          fill="transparent"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      <figcaption className="trace__readout">
        {hovered ? (
          <>
            <strong>
              {hovered[active].toFixed(spec.digits)} {spec.unit}
            </strong>{' '}
            at {timeLabel(hovered.t, protocol.duration)}
          </>
        ) : (
          <>
            {spec.label}, {spec.unit}. Lines mark each step of the protocol.
          </>
        )}
      </figcaption>
    </figure>
  )
}
