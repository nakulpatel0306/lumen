import { useState, type Ref } from 'react'
import { runtime } from '../sim/runtime'
import type { Profile, Sex } from '../sim/types'
import { useUi } from '../state/store'

const FITNESS: { label: string; vo2max: (p: Profile) => number }[] = [
  { label: 'Inactive', vo2max: (p) => (p.sex === 'male' ? 34 : 28) - 0.2 * Math.max(0, p.age - 25) },
  { label: 'Active', vo2max: (p) => (p.sex === 'male' ? 44 : 37) - 0.2 * Math.max(0, p.age - 25) },
  { label: 'Trained', vo2max: (p) => (p.sex === 'male' ? 55 : 47) - 0.2 * Math.max(0, p.age - 25) },
  { label: 'Elite', vo2max: (p) => (p.sex === 'male' ? 70 : 60) - 0.2 * Math.max(0, p.age - 25) },
]

export function ProfileDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const [draft, setDraft] = useState<Profile>(runtime.profile)
  const [fitness, setFitness] = useState(1)

  const apply = () => {
    const vo2max = Math.round(FITNESS[fitness].vo2max(draft))
    runtime.setProfile({ ...draft, vo2max })
    // Sex also picks which reference body is on screen.
    useUi.getState().setSex(draft.sex)
    useUi.getState().sync()
  }

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="profile-title">
      <form
        method="dialog"
        onSubmit={() => {
          apply()
        }}
      >
        <h2 id="profile-title">Patient</h2>
        <p>
          The model scales heart rate limits, lung capacity, blood volume and alcohol handling to the patient you describe. Sex also
          switches the reference body on screen.
        </p>
        <div className="dialog__grid">
          <label>
            Age
            <input type="number" min={16} max={85} value={draft.age} onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })} />
          </label>
          <label>
            Weight (kg)
            <input
              type="number"
              min={40}
              max={150}
              value={draft.massKg}
              onChange={(e) => setDraft({ ...draft, massKg: Number(e.target.value) })}
            />
          </label>
          <label>
            Resting heart rate
            <input
              type="number"
              min={40}
              max={100}
              value={draft.restingHr}
              onChange={(e) => setDraft({ ...draft, restingHr: Number(e.target.value) })}
            />
          </label>
          <fieldset>
            <legend>Sex</legend>
            <div className="segmented segmented--small">
              {(['male', 'female'] as Sex[]).map((s) => (
                <button type="button" key={s} role="radio" aria-checked={draft.sex === s} onClick={() => setDraft({ ...draft, sex: s })}>
                  {s === 'male' ? 'Male' : 'Female'}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <fieldset>
          <legend>Fitness</legend>
          <div className="segmented">
            {FITNESS.map((f, i) => (
              <button type="button" key={f.label} role="radio" aria-checked={fitness === i} onClick={() => setFitness(i)}>
                {f.label}
              </button>
            ))}
          </div>
          <p className="dialog__note">
            VO₂max about {Math.round(FITNESS[fitness].vo2max(draft))} mL/kg/min. Max heart rate about {Math.round(208 - 0.7 * draft.age)} bpm.
          </p>
        </fieldset>
        <div className="dialog__actions">
          <button type="submit" value="cancel" formNoValidate className="link-button" onClick={(e) => {
            e.preventDefault()
            ;(e.currentTarget.closest('dialog') as HTMLDialogElement).close()
          }}>
            Cancel
          </button>
          <button type="submit" className="button button--primary">
            Apply and restart
          </button>
        </div>
      </form>
    </dialog>
  )
}
