import { Fragment, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { askTutor, loadKey, saveKey, TutorError, type ChatTurn } from '../tutor/claude'
import { simulationContext } from '../tutor/context'
import { useUi } from '../state/store'

/** Just enough Markdown for tutor replies: paragraphs, bullet lists and bold. */
function Rich({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    )
  const blocks = text.trim().split(/\n{2,}/)
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => /^\s*([-*]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>
              ))}
            </ul>
          )
        }
        return <p key={i}>{inline(lines.join(' '))}</p>
      })}
    </>
  )
}

function KeyForm({ onSave }: { onSave: (key: string) => void }) {
  const [key, setKey] = useState('')
  const [remember, setRemember] = useState(false)
  const valid = key.trim().startsWith('sk-ant-')
  return (
    <form
      className="key-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        saveKey(key.trim(), remember)
        onSave(key.trim())
      }}
    >
      <h2>Ask about anything you see</h2>
      <p>
        The tutor is Claude, reading the live simulation as you ask. It runs in your browser with your own Anthropic API key; Lumen has no
        server and never sees it.
      </p>
      <label htmlFor="api-key">Anthropic API key</label>
      <input
        id="api-key"
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder="sk-ant-…"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        aria-invalid={key.length > 0 && !valid}
        aria-describedby="key-help"
      />
      <p id="key-help" className="key-form__help">
        {key.length > 0 && !valid ? 'Anthropic keys start with sk-ant-.' : 'Create one in the Anthropic Console under API keys.'}{' '}
        <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
          Open the Console
        </a>
      </p>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember on this device (otherwise it's forgotten when you close the tab)
      </label>
      <button className="button button--primary" type="submit" disabled={!valid}>
        Start the tutor
      </button>
    </form>
  )
}

export function Tutor() {
  const [apiKey, setApiKey] = useState(loadKey)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const log = useRef<HTMLDivElement>(null)
  const pending = useUi((s) => s.pendingQuestion)
  const handled = useRef<number | null>(null)

  const send = async (question: string) => {
    const q = question.trim()
    if (!q || streaming !== null || !apiKey) return
    const { selected, protocolId } = useUi.getState()
    const history = turns
    setTurns([...history, { role: 'user', text: q }])
    setDraft('')
    setError(null)
    setStreaming('')
    abort.current = new AbortController()
    try {
      const answer = await askTutor({
        apiKey,
        history,
        question: q,
        context: simulationContext(selected, protocolId),
        onText: setStreaming,
        signal: abort.current.signal,
      })
      setTurns((t) => [...t, { role: 'assistant', text: answer }])
    } catch (e) {
      // Drop the unanswered question so the conversation stays well-formed.
      setTurns(history)
      setDraft(q)
      setError(e instanceof TutorError ? e.message : 'Something went wrong.')
    } finally {
      setStreaming(null)
    }
  }

  const sendPending = useEffectEvent((text: string) => void send(text))

  useEffect(() => {
    if (!pending || handled.current === pending.id || !apiKey) return
    handled.current = pending.id
    sendPending(pending.text)
  }, [pending, apiKey])

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [turns, streaming])

  if (!apiKey) return <KeyForm onSave={setApiKey} />

  return (
    <div className="tutor">
      <div className="tutor__log" ref={log} aria-live="polite">
        {turns.length === 0 && streaming === null && (
          <div className="tutor__empty">
            <p>Ask why something is happening. The tutor sees the organ you’ve picked, the protocol step and every vital sign.</p>
            <div className="prompts">
              {['Why is my heart rate changing?', 'Where is my blood going right now?', 'What would happen if I stood up quickly?'].map((q) => (
                <button key={q} onClick={() => void send(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`bubble bubble--${t.role}`}>
            {t.role === 'assistant' ? <Rich text={t.text} /> : <p>{t.text}</p>}
          </div>
        ))}
        {streaming !== null && (
          <div className="bubble bubble--assistant bubble--streaming">
            {streaming ? <Rich text={streaming} /> : <p className="tutor__thinking">Reading the simulation…</p>}
          </div>
        )}
        {error && (
          <p className="tutor__error" role="alert">
            {error}
          </p>
        )}
      </div>
      <form
        className="tutor__compose"
        onSubmit={(e) => {
          e.preventDefault()
          void send(draft)
        }}
      >
        <label htmlFor="tutor-input" className="visually-hidden">
          Ask the tutor
        </label>
        <textarea
          id="tutor-input"
          rows={2}
          value={draft}
          placeholder="Ask about what you see…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send(draft)
            }
          }}
        />
        {streaming !== null ? (
          <button type="button" className="button" onClick={() => abort.current?.abort()}>
            Stop
          </button>
        ) : (
          <button type="submit" className="button button--primary" disabled={!draft.trim()}>
            Ask
          </button>
        )}
      </form>
      <div className="tutor__foot">
        <button
          className="link-button"
          onClick={() => {
            saveKey('', false)
            setApiKey('')
            setTurns([])
          }}
        >
          Forget key
        </button>
        {turns.length > 0 && (
          <button className="link-button" onClick={() => setTurns([])}>
            Clear conversation
          </button>
        )}
      </div>
    </div>
  )
}
