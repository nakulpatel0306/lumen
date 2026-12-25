import { ORGAN_BY_ID, type Metric } from '../body/organs'
import { GRADE_LABEL, protocolById, pubmedUrl, type Protocol } from '../sim/protocols'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'
import { GradeChip } from './Protocols'
import { TraceChart, type Series } from './TraceChart'

const CHART_SERIES: Record<string, Series[]> = {
  'cold-plunge': ['hr', 'rr', 'paco2'],
  sauna: ['hr', 'coreTemp', 'sbp'],
  'zone-2': ['hr', 'lactate', 'coreTemp'],
  sprints: ['hr', 'lactate'],
  espresso: ['caffeine', 'sbp'],
  'two-drinks': ['bac', 'hr'],
  'box-breathing': ['rr', 'hr'],
  'breath-hold': ['spo2', 'paco2', 'hr'],
  altitude: ['spo2', 'hr', 'rr'],
}

const TREND_LABEL = { up: 'above rest', down: 'below rest', steady: 'near rest' } as const

function MetricRow({ m }: { m: Metric }) {
  return (
    <div className="metric">
      <dt>{m.label}</dt>
      <dd>
        <span className="metric__value">{m.value}</span>
        {m.unit && <span className="metric__unit">{m.unit}</span>}
        {m.trend && m.trend !== 'steady' && (
          <span className={`metric__trend metric__trend--${m.trend}`} title={TREND_LABEL[m.trend]}>
            <span aria-hidden="true">{m.trend === 'up' ? '▲' : '▼'}</span>
            <span className="visually-hidden">{TREND_LABEL[m.trend]}</span>
          </span>
        )}
      </dd>
    </div>
  )
}

function OrganDetail({ onAsk }: { onAsk: (q: string) => void }) {
  const selected = useUi((s) => s.selected)!
  const readout = useUi((s) => s.readout)
  const organ = ORGAN_BY_ID[selected]
  return (
    <article className="detail">
      <header className="detail__head">
        <h2>{organ.name}</h2>
        <p className="detail__sub">{organ.role}</p>
      </header>
      <p className="detail__about">{organ.about}</p>
      <dl className="metrics">{organ.metrics(readout, runtime.rest).map((m) => <MetricRow key={m.label} m={m} />)}</dl>
      <h3>Key facts</h3>
      <ul className="facts">
        {organ.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <h3>Ask the tutor</h3>
      <div className="prompts">
        {organ.prompts.map((q) => (
          <button key={q} onClick={() => onAsk(q)}>
            {q}
          </button>
        ))}
      </div>
    </article>
  )
}

function LabDetail({ protocol, onAsk }: { protocol: Protocol; onAsk: (q: string) => void }) {
  const finished = useUi((s) => s.finished)
  const { verdict } = protocol
  return (
    <article className="detail">
      <header className="detail__head">
        <h2>{protocol.name}</h2>
        <p className="detail__sub">{protocol.system}</p>
      </header>
      {finished ? (
        <section className="lab-points">
          <h3>Key points</h3>
          <ul className="facts">
            {protocol.takeaways.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <h3>Objectives</h3>
          <ul className="facts">
            {protocol.objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </section>
      )}
      <TraceChart key={protocol.id} protocol={protocol} series={CHART_SERIES[protocol.id] ?? ['hr']} />
      <div className="prompts">
        <button onClick={() => onAsk(`Explain the physiology behind what is happening right now in the ${protocol.name.toLowerCase()} lab.`)}>
          Explain what’s happening now
        </button>
      </div>
      {protocol.safety && (
        <p className="safety">
          <strong>Safety.</strong> {protocol.safety}
        </p>
      )}
      <details className="evidence">
        <summary>
          Evidence check <GradeChip grade={verdict.grade} />
        </summary>
        <p className="verdict__headline">{verdict.headline}</p>
        <ul className="claims">
          {verdict.claims.map((c) => (
            <li key={c.claim} className="claim">
              <div className="claim__top">
                <span className="claim__text">“{c.claim}”</span>
                <span className={`claim__grade grade-text--${c.grade}`}>{GRADE_LABEL[c.grade]}</span>
              </div>
              <p>{c.reality}</p>
            </li>
          ))}
        </ul>
        <h3>Sources</h3>
        <ul className="sources">
          {protocol.sources.map((s) => (
            <li key={s.label}>
              <a href={pubmedUrl(s)} target="_blank" rel="noreferrer">
                {s.label}
              </a>
              <span>{s.title}</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}

export function DetailPanel({ onAsk }: { onAsk: (q: string) => void }) {
  const selected = useUi((s) => s.selected)
  const protocolId = useUi((s) => s.protocolId)
  const protocol = protocolId ? protocolById(protocolId) : undefined
  if (selected) return <OrganDetail onAsk={onAsk} />
  if (protocol) return <LabDetail protocol={protocol} onAsk={onAsk} />
  return null
}
