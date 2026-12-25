import { advance, applyDose, DEFAULT_PROFILE, initialState, readout, RESTING_INPUTS } from './engine'
import type { Keyframe, Protocol } from './protocols'
import type { Dose, Inputs, Profile, Readout, State } from './types'

// Owns the live simulation outside React. The model can run hundreds of times
// faster than real time, but the heartbeat and breathing shown on screen use a
// separate display clock so the monitor always looks physiological.

export interface TracePoint {
  t: number
  hr: number
  spo2: number
  sbp: number
  coreTemp: number
  rr: number
  lactate: number
  bac: number
  caffeine: number
  paco2: number
}

export interface Playback {
  protocol: Protocol
  /** Index of the last keyframe applied. */
  index: number
  finished: boolean
}

type Listener = (dt: number) => void

const TRACE_POINTS = 320
const BOX_CYCLE_S = 16

class Runtime {
  profile: Profile = DEFAULT_PROFILE
  inputs: Inputs = RESTING_INPUTS
  state: State = initialState(DEFAULT_PROFILE)
  rest: Readout = readout(this.state, RESTING_INPUTS, DEFAULT_PROFILE)
  current: Readout = this.rest
  playback: Playback | null = null
  playing = true
  speed = 1
  trace: TracePoint[] = []

  /** Seconds since the last R wave, in real time. */
  beatClock = 0
  /** Length of the current beat, fixed when it starts so the trace stays continuous. */
  beatInterval = 1
  /** 0..1 position through the current breath, in real time. */
  breathPhase = 0
  /** Smoothed lung volume, 0 empty to 1 full, for the lungs and the monitor. */
  lungVolume = 0.3

  private listeners = new Set<Listener>()
  private traceEvery = 1
  private sinceTrace = 0
  private boxClock = 0

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  setProfile(profile: Profile) {
    this.profile = profile
    this.rest = readout(initialState(profile), RESTING_INPUTS, profile)
    if (this.playback) this.start(this.playback.protocol)
    else this.reset()
  }

  /** Back to a resting body in free mode. */
  reset() {
    this.playback = null
    this.inputs = RESTING_INPUTS
    this.state = initialState(this.profile)
    this.speed = 1
    this.playing = true
    this.startTrace(600)
    this.refresh()
  }

  start(protocol: Protocol) {
    this.inputs = RESTING_INPUTS
    this.state = initialState(this.profile)
    this.playback = { protocol, index: -1, finished: false }
    this.speed = protocol.speed
    this.playing = true
    this.startTrace(protocol.duration)
    this.applyDue(0)
    this.refresh()
  }

  setInputs(patch: Partial<Inputs>) {
    this.inputs = { ...this.inputs, ...patch }
  }

  dose(d: Dose) {
    this.state = applyDose(this.state, d, this.profile)
  }

  /** Called once per animation frame with real elapsed seconds. */
  tick(realDt: number) {
    const dt = Math.min(realDt, 0.1)
    if (this.playing) this.advanceSim(dt * this.speed)
    this.advanceDisplay(dt)
    this.listeners.forEach((fn) => fn(dt))
  }

  /** Current keyframe for captions. */
  get keyframe(): Keyframe | null {
    const pb = this.playback
    return pb && pb.index >= 0 ? pb.protocol.keyframes[pb.index] : null
  }

  private advanceSim(simDt: number) {
    const pb = this.playback
    if (pb && !pb.finished) {
      const end = Math.min(this.state.t + simDt, pb.protocol.duration)
      let next = pb.protocol.keyframes[pb.index + 1]
      while (next && next.t <= end) {
        this.step(next.t - this.state.t)
        this.applyDue(next.t)
        next = pb.protocol.keyframes[pb.index + 1]
      }
      this.step(end - this.state.t)
      if (end >= pb.protocol.duration) {
        pb.finished = true
        this.playing = false
      }
    } else {
      this.step(simDt)
    }
    this.refresh()
  }

  private step(simDt: number) {
    if (simDt <= 0) return
    this.state = advance(this.state, this.inputs, this.profile, simDt)
    this.sinceTrace += simDt
    if (this.sinceTrace >= this.traceEvery) {
      this.sinceTrace = 0
      this.pushTrace()
    }
  }

  private applyDue(t: number) {
    const pb = this.playback
    if (!pb) return
    let next = pb.protocol.keyframes[pb.index + 1]
    while (next && next.t <= t) {
      const patch = typeof next.inputs === 'function' ? next.inputs(this.profile) : next.inputs
      if (patch) this.setInputs(patch)
      next.doses?.forEach((d) => this.dose(d))
      pb.index += 1
      next = pb.protocol.keyframes[pb.index + 1]
    }
  }

  private refresh() {
    this.current = readout(this.state, this.inputs, this.profile)
  }

  private startTrace(duration: number) {
    this.trace = []
    this.traceEvery = duration / TRACE_POINTS
    this.sinceTrace = 0
    this.pushTrace()
  }

  private pushTrace() {
    const r = readout(this.state, this.inputs, this.profile)
    this.trace.push({
      t: this.state.t,
      hr: r.hr,
      spo2: r.spo2,
      sbp: r.sbp,
      coreTemp: r.coreTemp,
      rr: r.rr,
      lactate: r.lactate,
      bac: r.bac,
      caffeine: r.caffeineMgPerL,
      paco2: r.paco2,
    })
    // Free mode runs forever: keep a rolling window.
    if (this.trace.length > TRACE_POINTS * 1.5) this.trace.splice(0, this.trace.length - TRACE_POINTS)
  }

  private advanceDisplay(dt: number) {
    const r = this.current
    const breathing = this.inputs.breathing
    const holding = breathing === 'hold' || breathing === 'exhale-hold'

    // Respiratory sinus arrhythmia: the heart speeds on the in-breath. The swing
    // is larger with slow breathing and vanishes at high heart rates.
    const vagal = Math.min(1, Math.max(0, (120 - r.hr) / 60))
    const depth = (breathing === 'box' ? 0.09 : 0.035) * vagal
    const rsa = holding ? 0 : depth * Math.sin(this.breathPhase * Math.PI * 2)
    const rate = Math.max(30, r.hr * (1 + rsa))
    this.beatClock += dt
    if (this.beatClock >= this.beatInterval) {
      this.beatClock -= this.beatInterval
      this.beatInterval = 60 / rate
    }

    let target: number
    if (breathing === 'box') {
      this.boxClock = (this.boxClock + dt) % BOX_CYCLE_S
      this.breathPhase = this.boxClock / BOX_CYCLE_S
      target = boxVolume(this.breathPhase)
    } else if (holding) {
      target = breathing === 'exhale-hold' ? 0.05 : 0.95
    } else {
      this.boxClock = 0
      this.breathPhase = (this.breathPhase + (dt * r.rr) / 60) % 1
      target = breathVolume(this.breathPhase)
    }
    this.lungVolume += (target - this.lungVolume) * Math.min(1, dt * 10)
  }
}

/** Inhale over the first 40% of the cycle, then a passive, slowing exhale. */
function breathVolume(phase: number) {
  if (phase < 0.4) return 0.5 - 0.5 * Math.cos((phase / 0.4) * Math.PI)
  return Math.exp(-((phase - 0.4) / 0.6) * 4)
}

/** In 4, hold 4, out 4, hold 4. */
export function boxVolume(phase: number) {
  const q = Math.floor(phase * 4)
  const f = phase * 4 - q
  const ease = 0.5 - 0.5 * Math.cos(f * Math.PI)
  return [ease, 1, 1 - ease, 0][q]
}

export const BOX_STEPS = ['Breathe in', 'Hold', 'Breathe out', 'Hold'] as const

export const runtime = new Runtime()
