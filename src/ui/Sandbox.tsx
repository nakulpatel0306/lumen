import { useState } from 'react'
import { ORGANS } from '../body/organs'
import { runtime } from '../sim/runtime'
import type { Breathing, Surroundings } from '../sim/types'
import { useUi } from '../state/store'

const SPEEDS = [1, 10, 60] as const

const EFFORT_LABELS: [number, string][] = [
  [0, 'Resting'],
  [0.15, 'Strolling'],
  [0.35, 'Brisk walk'],
  [0.5, 'Easy jog'],
  [0.65, 'Tempo run'],
  [0.8, 'Hard intervals'],
  [0.95, 'All-out sprint'],
]

function effortLabel(intensity: number) {
  return EFFORT_LABELS.reduce((label, [at, name]) => (intensity >= at ? name : label), 'Resting')
}

const PLACES: { kind: Surroundings['kind']; label: string; temps: [number, number, number] }[] = [
  { kind: 'air', label: 'Air', temps: [-10, 22, 40] },
  { kind: 'water', label: 'Water', temps: [4, 15, 38] },
  { kind: 'sauna', label: 'Sauna', temps: [60, 80, 100] },
]

const BREATHING: { value: Breathing; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'box', label: 'Slow' },
  { value: 'hyper', label: 'Fast' },
  { value: 'hold', label: 'Hold' },
]

/** Free play: set what the body is doing and watch it respond. */
export function Sandbox() {
  // Mirror the runtime's inputs locally so the controls re-render.
  const [inputs, setLocal] = useState(runtime.inputs)
  const speed = useUi((s) => s.speed)
  const selected = useUi((s) => s.selected)
  const select = useUi((s) => s.select)

  const update = (patch: Partial<typeof inputs>) => {
    runtime.setInputs(patch)
    setLocal({ ...runtime.inputs })
  }
  const place = PLACES.find((p) => p.kind === inputs.surroundings.kind)!

  return (
    <div className="rail-section">
      <header className="rail-head">
        <h2>Your body, live</h2>
        <p>Change what you’re doing and watch every organ respond.</p>
      </header>

      <div className="control">
        <div className="control__row">
          <label htmlFor="effort">Effort</label>
          <output htmlFor="effort">{effortLabel(inputs.intensity)}</output>
        </div>
        <input
          id="effort"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={inputs.intensity}
          onChange={(e) => update({ intensity: Number(e.target.value) })}
        />
      </div>

      <div className="control">
        <div className="control__row">
          <span id="place-label">Surroundings</span>
          <output>{inputs.surroundings.tempC} °C</output>
        </div>
        <div className="segmented" role="radiogroup" aria-labelledby="place-label">
          {PLACES.map((p) => (
            <button
              key={p.kind}
              role="radio"
              aria-checked={p.kind === place.kind}
              onClick={() => update({ surroundings: { kind: p.kind, tempC: p.temps[1] } })}
            >
              {p.label}
            </button>
          ))}
        </div>
        <input
          aria-label={`${place.label} temperature`}
          type="range"
          min={place.temps[0]}
          max={place.temps[2]}
          step={1}
          value={inputs.surroundings.tempC}
          onChange={(e) => update({ surroundings: { kind: place.kind, tempC: Number(e.target.value) } })}
        />
      </div>

      <div className="control">
        <div className="control__row">
          <label htmlFor="altitude">Altitude</label>
          <output htmlFor="altitude">{inputs.altitudeM.toLocaleString()} m</output>
        </div>
        <input
          id="altitude"
          type="range"
          min={0}
          max={8849}
          step={1}
          value={inputs.altitudeM}
          onChange={(e) => update({ altitudeM: Number(e.target.value) })}
        />
        <label className="check">
          <input type="checkbox" checked={inputs.acclimatized} onChange={(e) => update({ acclimatized: e.target.checked })} />
          Acclimatized for weeks
        </label>
      </div>

      <div className="control">
        <span className="control__title" id="breath-label">
          Breathing
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="breath-label">
          {BREATHING.map((b) => (
            <button key={b.value} role="radio" aria-checked={inputs.breathing === b.value} onClick={() => update({ breathing: b.value })}>
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="control">
        <span className="control__title">Have something</span>
        <div className="doses">
          <button onClick={() => runtime.dose({ kind: 'caffeine', mg: 80 })}>
            Espresso <small>80 mg caffeine</small>
          </button>
          <button onClick={() => runtime.dose({ kind: 'alcohol', grams: 14 })}>
            A drink <small>14 g alcohol</small>
          </button>
          <button onClick={() => runtime.dose({ kind: 'water', ml: 250 })}>
            Water <small>250 mL</small>
          </button>
        </div>
      </div>

      <div className="control control--inline">
        <span className="control__title" id="speed-label">
          Clock
        </span>
        <div className="segmented segmented--small" role="radiogroup" aria-labelledby="speed-label">
          {SPEEDS.map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={speed === s}
              onClick={() => {
                runtime.speed = s
                useUi.getState().sync()
              }}
            >
              {s === 1 ? 'Real time' : `${s}×`}
            </button>
          ))}
        </div>
        <button
          className="link-button"
          onClick={() => {
            runtime.reset()
            setLocal({ ...runtime.inputs })
            useUi.getState().sync()
          }}
        >
          Reset body
        </button>
      </div>

      <nav className="organ-index" aria-label="Organs">
        <span className="control__title">Organs</span>
        <ul>
          {ORGANS.map((o) => (
            <li key={o.id}>
              <button aria-pressed={selected === o.id} onClick={() => select(selected === o.id ? null : o.id)}>
                {o.name}
                <span>{o.role}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
