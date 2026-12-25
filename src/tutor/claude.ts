import type Anthropic from '@anthropic-ai/sdk'
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages'

// The tutor runs entirely in the browser with the visitor's own API key, so
// Lumen has no server and never sees the key. By default the key lives only in
// memory for this tab. The visitor can opt in to localStorage, but github.io
// pages share an origin, so that's off unless they ask for it.

const KEY_STORAGE = 'lumen.anthropicKey'
const MODEL = 'claude-opus-5-5'

export function loadKey() {
  return localStorage.getItem(KEY_STORAGE) ?? ''
}

export function saveKey(key: string, remember: boolean) {
  if (remember) localStorage.setItem(KEY_STORAGE, key)
  else localStorage.removeItem(KEY_STORAGE)
}

const SYSTEM = `You are the tutor inside Lumen, an interactive 3D model of the human body running a live physiology simulation. Learners are students in medicine and the health sciences. They study organs, change the body's conditions (exercise, heat, cold water, altitude, breathing, caffeine, alcohol), and run physiology labs such as heat stress, maximal exercise, hypobaric hypoxia and ethanol pharmacokinetics.

Each question arrives with a snapshot of the simulation: the selected organ, the active lab and step, the inputs, and the current vital signs. Ground your answer in those numbers when they are relevant ("your heart rate is 104 because..."), and say plainly when a question goes beyond what the model simulates.

How to answer:
- Teach the mechanism step by step and use correct medical terminology, as a good physiology tutor would for a preclinical medical student. Link the numbers on screen to the underlying equations or control loops where it helps (Fick principle, alveolar gas equation, Starling forces, baroreflex).
- When it fits, end with one short clinical correlation or a question that checks understanding.
- Keep it short: two to four short paragraphs or a brief list. Use **bold** sparingly for key terms. No headings.
- Be honest about evidence and about the limits of the model. Distinguish observational associations from trial results.
- This is education, not medical advice. If someone describes symptoms, a medical condition, medication, pregnancy or a dangerous practice (breath-holding in water, extreme fasting, mixing alcohol and heat), give the general physiology and tell them to talk to a clinician; never give individual dosing or treatment advice.`

export type ChatTurn = { role: 'user' | 'assistant'; text: string }

export class TutorError extends Error {}

type Sdk = typeof Anthropic

function explain(Anthropic: Sdk, error: unknown): TutorError {
  if (error instanceof Anthropic.AuthenticationError) return new TutorError('That API key was rejected. Check it in your Anthropic Console and paste it again.')
  if (error instanceof Anthropic.PermissionDeniedError) return new TutorError('This key doesn’t have access to the model. Check the key’s workspace permissions.')
  if (error instanceof Anthropic.RateLimitError) return new TutorError('Rate limited by the API. Wait a few seconds and ask again.')
  if (error instanceof Anthropic.APIConnectionError) return new TutorError('Couldn’t reach the Anthropic API. Check your connection and try again.')
  if (error instanceof Anthropic.APIError) return new TutorError(`The API returned an error: ${error.message}`)
  return new TutorError(error instanceof Error ? error.message : 'Something went wrong.')
}

/**
 * Streams the tutor's reply. `context` is attached to the newest question only,
 * so earlier turns keep the snapshot that was true when they were asked.
 */
export async function askTutor(opts: {
  apiKey: string
  history: ChatTurn[]
  question: string
  context: string
  onText: (snapshot: string) => void
  signal: AbortSignal
}) {
  // Loaded on first question so visitors who never open the tutor don't download it.
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true })
  const messages: BetaMessageParam[] = [
    ...opts.history.map((t) => ({ role: t.role, content: t.text })),
    { role: 'user', content: `<simulation>\n${opts.context}\n</simulation>\n\n${opts.question}` },
  ]

  try {
    const stream = client.beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 4000,
        system: SYSTEM,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        messages,
      },
      { signal: opts.signal },
    )
    stream.on('text', (_delta, snapshot) => opts.onText(snapshot))
    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal') {
      throw new TutorError('The model declined to answer that one. Try rephrasing it as a question about how the body works.')
    }
    return message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  } catch (error) {
    if (error instanceof TutorError) throw error
    if (error instanceof Anthropic.APIUserAbortError) throw new TutorError('Stopped.')
    throw explain(Anthropic, error)
  }
}
