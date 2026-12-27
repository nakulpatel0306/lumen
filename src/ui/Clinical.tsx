import { CONDITION_GROUPS, CONDITIONS } from '../sim/conditions'
import type { ConditionId } from '../sim/conditions'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'

const SPEEDS = [1, 10, 60] as const

const STEPS: [number, string][] = [
  [0, 'None'],
  [0.25, 'Mild'],
  [0.5, 'Moderate'],
  [0.75, 'Severe'],
  [1, 'Critical'],
]

/** Give the body an illness or an injury and watch the monitor answer. */
export function Clinical() {
  const illness = useUi((s) => s.illness)
  const condition = useUi((s) => s.condition)
  const selectCondition = useUi((s) => s.selectCondition)
  const speed = useUi((s) => s.speed)

  const set = (id: ConditionId, severity: number) => {
    const next = { ...runtime.inputs.illness }
    if (severity <= 0) delete next[id]
    else next[id] = severity
    runtime.setInputs({ illness: next })
    useUi.getState().sync()
  }

  const active = CONDITIONS.filter((c) => (illness[c.id] ?? 0) > 0).length

  return (
    <div className="rail-section clinical">
      {CONDITION_GROUPS.map((group) => (
        <section key={group} className="lab-group">
          <h3>{group}</h3>
          <ul className="condition-list">
            {CONDITIONS.filter((c) => c.group === group).map((c) => {
              const severity = illness[c.id] ?? 0
              const open = condition === c.id
              return (
                <li key={c.id} className={severity > 0 ? 'condition condition--on' : 'condition'}>
                  <button className="condition__name" aria-pressed={open} onClick={() => selectCondition(open ? null : c.id)}>
                    <span>{c.name}</span>
                    {severity > 0 && <small>{STEPS.find(([v]) => v === severity)?.[1] ?? 'Active'}</small>}
                  </button>
                  {open && (
                    <div className="condition__severity">
                      {STEPS.map(([value, label]) => (
                        <button key={label} aria-pressed={severity === value} onClick={() => set(c.id, value)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <div className="control control--inline">
        <span className="control__title" id="clinical-speed">
          Clock
        </span>
        <div className="segmented segmented--small" role="radiogroup" aria-labelledby="clinical-speed">
          {SPEEDS.map((v) => (
            <button
              key={v}
              role="radio"
              aria-checked={speed === v}
              onClick={() => {
                runtime.speed = v
                useUi.getState().sync()
              }}
            >
              {v === 1 ? 'Real time' : `${v}×`}
            </button>
          ))}
        </div>
      </div>
      {active > 0 && (
        <button
          className="link-button rail-clear"
          onClick={() => {
            runtime.setInputs({ illness: {} })
            useUi.getState().sync()
          }}
        >
          Clear all {active === 1 ? 'illness' : 'illnesses'}
        </button>
      )}
      <p className="rail-fine">
        Severity scales one set of physiological levers, so conditions stack. Everything is a teaching model, not a diagnosis.
      </p>
    </div>
  )
}
