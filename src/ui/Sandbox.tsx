import { useState } from 'react'
import { BRAIN_DIVISIONS, BRAIN_REGIONS } from '../body/brain'
import { BONE_GROUPS, FRAME_PARTS, MUSCLE_GROUPS, type FrameKind } from '../body/frameParts'
import { organName, type OrganId } from '../body/organs'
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

const SYSTEMS: { name: string; organs: OrganId[] }[] = [
  { name: 'Cardiorespiratory', organs: ['heart', 'lungs'] },
  { name: 'Nervous', organs: ['brain'] },
  { name: 'Digestive', organs: ['stomach', 'intestines', 'liver', 'pancreas'] },
  { name: 'Renal', organs: ['kidneys', 'bladder'] },
  { name: 'Lymphatic and skin', organs: ['spleen', 'skin'] },
  { name: 'Reproductive', organs: ['reproductive'] },
]

function OrganIndex() {
  const selected = useUi((s) => s.selected)
  const select = useUi((s) => s.select)
  const sex = useUi((s) => s.sex)
  return (
    <nav className="organ-index" aria-label="Organs">
      {SYSTEMS.map((sys) => (
        <section key={sys.name}>
          <h3>{sys.name}</h3>
          <ul>
            {sys.organs.map((id) => (
              <li key={id}>
                <button aria-pressed={selected === id} onClick={() => select(selected === id ? null : id)}>
                  {organName(id, sex)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  )
}

/** The brain's own index, because fifteen regions do not fit the organ list. */
function BrainIndex() {
  const selected = useUi((s) => s.brainRegion)
  const selectBrain = useUi((s) => s.selectBrain)
  return (
    <details className="brain-index">
      <summary>Brain regions</summary>
      <nav className="organ-index" aria-label="Brain regions">
        {BRAIN_DIVISIONS.map((division) => (
          <section key={division}>
            <h3>{division}</h3>
            <ul>
              {BRAIN_REGIONS.filter((r) => r.division === division).map((r) => (
                <li key={r.id}>
                  <button aria-pressed={selected === r.id} onClick={() => selectBrain(selected === r.id ? null : r.id)}>
                    <span className="swatch" style={{ background: r.color }} aria-hidden="true" />
                    {r.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </details>
  )
}

/** Bones and muscles, each folded away: thirty-two parts would bury the organs. */
function FrameIndex({ kind, label, groups }: { kind: FrameKind; label: string; groups: string[] }) {
  const selected = useUi((s) => s.framePart)
  const selectFrame = useUi((s) => s.selectFrame)
  const layers = useUi((s) => s.layers)
  const toggleLayer = useUi((s) => s.toggleLayer)
  const layer = kind === 'bone' ? 'skeleton' : 'muscles'

  return (
    <details className="brain-index">
      <summary>{label}</summary>
      {!layers[layer] && (
        <button className="rail-clear" onClick={() => toggleLayer(layer)}>
          Show the {kind === 'bone' ? 'skeleton' : 'muscles'}
        </button>
      )}
      <nav className="organ-index" aria-label={label}>
        {groups.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            <ul>
              {FRAME_PARTS.filter((p) => p.kind === kind && p.group === group).map((p) => (
                <li key={p.id}>
                  <button aria-pressed={selected === p.id} onClick={() => selectFrame(selected === p.id ? null : p.id)}>
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </details>
  )
}

/** Set what the body is doing and watch it respond. Folded away until wanted. */
function Conditions() {
  // Mirror the runtime's inputs locally so the controls re-render.
  const [inputs, setLocal] = useState(runtime.inputs)
  const speed = useUi((s) => s.speed)

  const update = (patch: Partial<typeof inputs>) => {
    runtime.setInputs(patch)
    setLocal({ ...runtime.inputs })
  }
  const place = PLACES.find((p) => p.kind === inputs.surroundings.kind)!

  return (
    <details className="conditions">
      <summary>Conditions</summary>
      <div className="conditions__body">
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
            <span id="place-label">Environment</span>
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
          <span className="control__title">Intake</span>
          <div className="doses">
            <button onClick={() => runtime.dose({ kind: 'caffeine', mg: 80 })}>
              Caffeine <small>80 mg</small>
            </button>
            <button onClick={() => runtime.dose({ kind: 'alcohol', grams: 14 })}>
              Ethanol <small>14 g</small>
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
            Reset
          </button>
        </div>
      </div>
    </details>
  )
}

export function Explore() {
  return (
    <div className="rail-section">
      <OrganIndex />
      <BrainIndex />
      <FrameIndex kind="bone" label="Bones" groups={BONE_GROUPS} />
      <FrameIndex kind="muscle" label="Muscles" groups={MUSCLE_GROUPS} />
      <Conditions />
      <p className="rail-fine">
        A teaching model calibrated to a healthy adult, not a clinical tool. Anatomy from the{' '}
        <a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noreferrer">
          HuBMAP Human Reference Atlas
        </a>{' '}
        (CC BY 4.0).
      </p>
    </div>
  )
}
