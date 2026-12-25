import { ORGAN_BY_ID, type OrganId } from '../body/organs'
import { useQuiz } from '../state/quiz'
import { useUi } from '../state/store'

const WHERE: Record<OrganId, string> = {
  brain: 'It sits inside the skull.',
  heart: 'It sits between the lungs, tilted to the left.',
  lungs: 'They fill most of the chest on both sides of the heart.',
  liver: 'It sits under the right side of the diaphragm, just below the right lung.',
  stomach: 'It curves under the left side of the diaphragm.',
  spleen: 'It tucks in behind the stomach on the far left.',
  pancreas: 'It lies crosswise behind the stomach, the pale one.',
  kidneys: 'They sit against the back wall, either side of the spine.',
  intestines: 'They fill the lower abdomen, the coiled tubes.',
  bladder: 'It sits low in the pelvis, at the bottom of the abdomen.',
  reproductive: 'It sits in the pelvis, behind and below the bladder.',
  skin: 'It wraps everything.',
}

export function Quiz() {
  const { round, index, score, answer, best, start, answerOption, next } = useQuiz()
  const q = round[index]

  if (!q) {
    const pct = score / round.length
    return (
      <div className="rail-section quiz">
        <header className="rail-head">
          <h2>
            {score} of {round.length}
          </h2>
          <p>
            {pct === 1 ? 'A perfect round.' : pct >= 0.7 ? 'Solid anatomy.' : 'Run a few labs and try again.'} Your best is {best}.
          </p>
        </header>
        <button className="button button--primary" onClick={start}>
          New round
        </button>
      </div>
    )
  }

  return (
    <div className="rail-section quiz">
      <header className="rail-head">
        <p className="quiz__progress">
          Question {index + 1} of {round.length}, {score} right so far
        </p>
        <div className="quiz__bar" aria-hidden="true">
          {round.map((_, i) => (
            <span key={i} data-state={i < index ? 'done' : i === index ? 'now' : 'todo'} />
          ))}
        </div>
      </header>

      {q.kind === 'find' ? (
        <div className="quiz__card">
          <h2 className="quiz__prompt">Find the organ on the body</h2>
          <p className="quiz__clue">{q.clue}</p>
          {!answer && <p className="quiz__hint">Click it in the 3D view. Drag to rotate, scroll to zoom.</p>}
          {answer && (
            <p className={`quiz__result quiz__result--${answer.correct ? 'right' : 'wrong'}`} role="status">
              {answer.correct ? (
                <>Yes: the {ORGAN_BY_ID[q.organ].name.toLowerCase()}.</>
              ) : (
                <>
                  That’s the {ORGAN_BY_ID[answer.pick as OrganId].name.toLowerCase()}. We wanted the{' '}
                  {ORGAN_BY_ID[q.organ].name.toLowerCase()}. {WHERE[q.organ]}
                </>
              )}
            </p>
          )}
        </div>
      ) : (
        <div className="quiz__card">
          <h2 className="quiz__prompt">Predict it</h2>
          <p className="quiz__clue">{q.prompt}</p>
          <div className="quiz__options">
            {q.options.map((o, i) => {
              const state = !answer ? undefined : i === q.answer ? 'right' : i === answer.pick ? 'wrong' : 'other'
              return (
                <button key={o} data-state={state} disabled={!!answer} onClick={() => answerOption(i)}>
                  {o}
                </button>
              )
            })}
          </div>
          {answer && (
            <div role="status">
              <p className={`quiz__result quiz__result--${answer.correct ? 'right' : 'wrong'}`}>
                {answer.correct ? 'Right. ' : 'Not quite. '}
                {q.why}
              </p>
              <button
                className="link-button"
                onClick={() => {
                  useUi.getState().setMode('protocols')
                  useUi.getState().startProtocol(q.protocolId)
                }}
              >
                Watch it happen
              </button>
            </div>
          )}
        </div>
      )}

      {answer && (
        <button className="button button--primary" onClick={next} autoFocus>
          {index + 1 < round.length ? 'Next question' : 'See your score'}
        </button>
      )}
    </div>
  )
}
