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
        <button className="link-button" onClick={() => useUi.getState().select(null)}>
          Close
        </button>
      </header>
      <p className="detail__about">{organ.about}</p>
      <dl className="metrics">{organ.metrics(readout, runtime.rest).map((m) => <MetricRow key={m.label} m={m} />)}</dl>
      <h3>Worth knowing</h3>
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

function Verdict({ protocol, onAsk }: { protocol: Protocol; onAsk: (q: string) => void }) {
  const { verdict } = protocol
  return (
    <article className="detail">
      <header className="detail__head">
        <h2>{protocol.name}</h2>
        <p className="detail__sub">{protocol.tag}</p>
      </header>
      <TraceChart key={protocol.id} protocol={protocol} series={CHART_SERIES[protocol.id] ?? ['hr']} />
      <section className="verdict">
        <div className="verdict__grade">
          <GradeChip grade={verdict.grade} />
        </div>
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
      </section>
      {protocol.safety && (
        <p className="safety">
          <strong>Safety.</strong> {protocol.safety}
        </p>
      )}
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
      <div className="prompts">
        <button onClick={() => onAsk(`Explain what is happening in my body right now during the ${protocol.name.toLowerCase()} protocol.`)}>
          Explain what’s happening right now
        </button>
      </div>
    </article>
  )
}

function Welcome() {
  return (
    <article className="detail detail--welcome">
      <h2>Pick an organ, or run a trend</h2>
      <p>
        Everything here runs on a live model of human physiology. Heart rate, breathing, blood pressure, oxygen, temperature and where your
        blood goes all respond to what the body is doing.
      </p>
      <ul className="facts">
        <li>Click an organ on the body to see what it’s doing right now.</li>
        <li>Switch to Flow view to see which organs are getting more or less blood than at rest.</li>
        <li>Open Trends to put cold plunges, saunas, zone 2 and more to the test.</li>
      </ul>
      <p className="detail__fine">An educational model, not medical advice. Calibrated to textbook ranges for a healthy adult.</p>
      <p className="detail__fine">
        Anatomy from the{' '}
        <a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noreferrer">
          HuBMAP Human Reference Atlas
        </a>{' '}
        (CC BY 4.0), simplified for the web. The stomach is drawn by hand.
      </p>
    </article>
  )
}

export function DetailPanel({ onAsk }: { onAsk: (q: string) => void }) {
  const selected = useUi((s) => s.selected)
  const protocolId = useUi((s) => s.protocolId)
  const protocol = protocolId ? protocolById(protocolId) : undefined
  if (selected) return <OrganDetail onAsk={onAsk} />
  if (protocol) return <Verdict protocol={protocol} onAsk={onAsk} />
  return <Welcome />
}
