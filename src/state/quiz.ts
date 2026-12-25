import { create } from 'zustand'
import type { OrganId } from '../body/organs'
import { newRound, type Question } from '../quiz/questions'

const BEST_KEY = 'lumen.quizBest'

interface QuizState {
  round: Question[]
  index: number
  score: number
  /** The answer given to the current question, or null while waiting. */
  answer: { correct: boolean; pick: OrganId | number } | null
  best: number
  start: () => void
  answerOrgan: (id: OrganId) => void
  answerOption: (i: number) => void
  next: () => void
}

export const useQuiz = create<QuizState>((set, get) => ({
  round: newRound(),
  index: 0,
  score: 0,
  answer: null,
  best: Number(localStorage.getItem(BEST_KEY) ?? 0),
  start: () => set({ round: newRound(), index: 0, score: 0, answer: null }),
  answerOrgan: (id) => {
    const { round, index, answer, score } = get()
    const q = round[index]
    if (!q || q.kind !== 'find' || answer) return
    const correct = id === q.organ
    set({ answer: { correct, pick: id }, score: score + (correct ? 1 : 0) })
  },
  answerOption: (i) => {
    const { round, index, answer, score } = get()
    const q = round[index]
    if (!q || q.kind !== 'predict' || answer) return
    const correct = i === q.answer
    set({ answer: { correct, pick: i }, score: score + (correct ? 1 : 0) })
  },
  next: () => {
    const { index, round, score, best } = get()
    const done = index + 1 >= round.length
    if (done && score > best) localStorage.setItem(BEST_KEY, String(score))
    set({ index: index + 1, answer: null, best: done ? Math.max(best, score) : best })
  },
}))
