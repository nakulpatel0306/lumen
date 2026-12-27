import { useEffect, useRef } from 'react'
import { runtime } from '../sim/runtime'
import { ecg, pleth } from '../sim/waveforms'
import { useUi } from '../state/store'

// A patient-monitor strip: traces sweep left to right and overwrite
// themselves, like the real thing, instead of scrolling.

const SWEEP_PX_PER_S = 110
const GAP_PX = 14

type Trace = 'ecg' | 'pleth' | 'resp'

function sample(trace: Trace) {
  const r = runtime.current
  const rr = runtime.beatInterval
  switch (trace) {
    case 'ecg':
      return ecg(runtime.beatClock, rr) * 0.8
    case 'pleth': {
      // Perfusion index: cold skin clamps the fingertip pulse down to a ripple.
      const perfusion = Math.min(1.3, Math.sqrt(r.flows.skin / runtime.rest.flows.skin))
      const strength = Math.min(1.2, r.sv / runtime.rest.sv) * Math.max(0.15, perfusion)
      return pleth(runtime.beatClock, rr) * strength * 0.85
    }
    case 'resp':
      return runtime.lungVolume
  }
}

function Sweep({ trace, color, label }: { trace: Trace; color: string; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let width = 0
    let height = 0
    let x = 0
    let lastY: number | null = null
    const dpr = Math.min(2, window.devicePixelRatio || 1)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      x = 0
      lastY = null
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const toY = (v: number) => {
      const pad = 6
      if (trace === 'resp') return height - pad - v * (height - pad * 2)
      return height * 0.62 - v * (height * 0.5)
    }

    const unsubscribe = runtime.subscribe((dt) => {
      if (!width) return
      const nextX = x + dt * SWEEP_PX_PER_S
      const y = toY(sample(trace))
      ctx.clearRect(x, 0, Math.min(GAP_PX + (nextX - x), width - x), height)
      if (nextX >= width) ctx.clearRect(0, 0, GAP_PX, height)
      ctx.strokeStyle = color
      // Phosphor glow, like a real bedside monitor.
      ctx.shadowColor = color
      ctx.shadowBlur = 6
      ctx.lineWidth = 1.6
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(x, lastY ?? y)
      ctx.lineTo(Math.min(nextX, width), y)
      ctx.stroke()
      lastY = y
      x = nextX
      if (x >= width) {
        x = 0
        lastY = null
      }
    })
    return () => {
      unsubscribe()
      observer.disconnect()
    }
  }, [trace, color])

  return (
    <div className="sweep">
      <span className="sweep__label" style={{ color }}>
        {label}
      </span>
      <canvas ref={canvasRef} className="sweep__canvas" aria-hidden="true" />
    </div>
  )
}

function Numeric({
  label,
  value,
  unit,
  color,
  sub,
  state,
}: {
  label: string
  value: string
  unit: string
  color: string
  sub?: string
  state?: 'warn' | 'critical'
}) {
  return (
    <div className={state ? `numeric numeric--${state}` : 'numeric'} style={state ? undefined : { color }}>
      <span className="numeric__label">{label}</span>
      <span className="numeric__value">{value}</span>
      <span className="numeric__unit">{sub ?? unit}</span>
    </div>
  )
}

function clock(seconds: number) {
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

export function Monitor() {
  const r = useUi((s) => s.readout)
  const simTime = useUi((s) => s.simTime)
  const speed = useUi((s) => s.speed)
  const playing = useUi((s) => s.playing)
  const holding = r.holdSeconds > 0
  const worst = (critical: boolean, warn: boolean) => (critical ? 'critical' : warn ? 'warn' : undefined)

  return (
    <section className="monitor panel" aria-label="Vital signs monitor">
      <div className="monitor__traces">
        <Sweep trace="ecg" color="#7ee2b4" label="II" />
        <Sweep trace="pleth" color="#8fd0ff" label="Pleth" />
        <Sweep trace="resp" color="#f3d48b" label="Resp" />
      </div>
      <div className="monitor__numbers">
        <Numeric label="HR" value={r.hr.toFixed(0)} unit="bpm" color="#7ee2b4" state={worst(r.hr > 150, r.hr > 120 || r.hr < 45)} />
        <Numeric label="SpO₂" value={r.spo2.toFixed(0)} unit="%" color="#8fd0ff" state={worst(r.spo2 < 85, r.spo2 < 92)} />
        <Numeric
          label="RR"
          value={holding ? '0' : r.rr.toFixed(0)}
          unit="/min"
          sub={holding ? `apnea ${r.holdSeconds.toFixed(0)}s` : undefined}
          color="#f3d48b"
          state={worst(!holding && r.rr > 32, !holding && r.rr > 24)}
        />
        <Numeric
          label="NIBP"
          value={`${r.sbp.toFixed(0)}/${r.dbp.toFixed(0)}`}
          unit="mmHg"
          color="#f1f0f7"
          state={worst(r.sbp < 80, r.sbp < 95 || r.shockIndex > 0.9)}
        />
        <Numeric
          label="Temp"
          value={r.coreTemp.toFixed(1)}
          unit="°C core"
          color="#f6b6cb"
          state={worst(r.coreTemp > 39.5 || r.coreTemp < 35, r.coreTemp > 38 || r.coreTemp < 36)}
        />
        <div className="monitor__clock">
          <span>{clock(simTime)}</span>
          <span className="monitor__speed">{playing ? (speed === 1 ? 'real time' : `${speed}× speed`) : 'paused'}</span>
        </div>
      </div>
    </section>
  )
}

/**
 * The alarm chips. They live on the stage rather than in the monitor: the
 * monitor clips its own overflow, and anything fixed inside it loses to the
 * canvas on z-order.
 */
export function Alerts() {
  const alerts = useUi((s) => s.readout.alerts)
  if (alerts.length === 0) return null
  return (
    <div className="alerts" role="status">
      {alerts.slice(0, 3).map((a) => (
        <span key={a.label} className={`alert alert--${a.level}`} title={a.detail}>
          {a.label}
        </span>
      ))}
    </div>
  )
}
