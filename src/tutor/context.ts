import { ORGAN_BY_ID, type OrganId } from '../body/organs'
import { protocolById } from '../sim/protocols'
import { runtime } from '../sim/runtime'

const f = (n: number, d = 0) => n.toFixed(d)

/** A compact, numbers-first description of the simulation for the tutor. */
export function simulationContext(selected: OrganId | null, protocolId: string | null) {
  const r = runtime.current
  const rest = runtime.rest
  const p = runtime.profile
  const i = runtime.inputs
  const lines: string[] = []

  lines.push(`Person: ${p.age}-year-old ${p.sex}, ${p.massKg} kg, resting HR ${p.restingHr}, VO2max ${p.vo2max} mL/kg/min.`)
  const place = i.surroundings.kind === 'water' ? 'in water' : i.surroundings.kind === 'sauna' ? 'in a sauna' : 'in air'
  lines.push(
    `Doing: effort ${f(i.intensity * 100)}% of VO2 reserve, ${place} at ${i.surroundings.tempC} °C, altitude ${i.altitudeM} m${i.acclimatized ? ' (acclimatized)' : ''}, breathing ${i.breathing}.`,
  )

  const protocol = protocolId ? protocolById(protocolId) : undefined
  const step = runtime.keyframe
  if (protocol) {
    lines.push(`Protocol: ${protocol.name}, ${f(runtime.state.t / 60, 1)} of ${f(protocol.duration / 60)} simulated minutes.`)
    if (step) lines.push(`Current step: "${step.title}": ${step.body}`)
  }
  if (selected) lines.push(`Selected organ: ${ORGAN_BY_ID[selected].name}.`)

  lines.push(
    `Vitals now (rest in brackets): HR ${f(r.hr)} (${f(rest.hr)}) bpm; BP ${f(r.sbp)}/${f(r.dbp)} (${f(rest.sbp)}/${f(rest.dbp)}); stroke volume ${f(r.sv)} mL; cardiac output ${f(r.co, 1)} (${f(rest.co, 1)}) L/min; breathing ${f(r.rr)} /min, ${f(r.ve, 1)} L/min; SpO2 ${f(r.spo2)}%; PaO2 ${f(r.pao2)} mmHg; PaCO2 ${f(r.paco2)} mmHg; pH ${f(r.ph, 2)}; core ${f(r.coreTemp, 2)} °C; skin ${f(r.skinTemp, 1)} °C; lactate ${f(r.lactate, 1)} mmol/L.`,
  )
  const fl = r.flows
  lines.push(
    `Blood flow L/min (rest): brain ${f(fl.brain, 2)} (${f(rest.flows.brain, 2)}), heart muscle ${f(fl.heart, 2)} (${f(rest.flows.heart, 2)}), kidneys ${f(fl.kidneys, 2)} (${f(rest.flows.kidneys, 2)}), gut and liver ${f(fl.splanchnic, 2)} (${f(rest.flows.splanchnic, 2)}), skin ${f(fl.skin, 2)} (${f(rest.flows.skin, 2)}), muscle ${f(fl.muscle, 2)} (${f(rest.flows.muscle, 2)}).`,
  )
  const extras: string[] = []
  if (r.caffeineMgPerL > 0.05) extras.push(`caffeine ${f(r.caffeineMgPerL, 1)} mg/L`)
  if (r.bac > 0.001) extras.push(`blood alcohol ${f(r.bac, 3)} g/dL`)
  if (r.dehydration > 0.1) extras.push(`body water lost ${f(r.dehydration, 1)}%`)
  if (r.holdSeconds > 0) extras.push(`breath held for ${f(r.holdSeconds)} s`)
  if (r.coldShock > 0.05) extras.push(`cold shock drive ${f(r.coldShock * 100)}%`)
  if (r.spleenVolume < 0.97) extras.push(`spleen at ${f(r.spleenVolume * 100)}% of resting volume`)
  if (extras.length) lines.push(`Also: ${extras.join('; ')}.`)
  return lines.join('\n')
}
