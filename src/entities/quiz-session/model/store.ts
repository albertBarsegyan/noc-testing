import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Question } from '../../question/model/types'
import { createGroups } from '../../quiz-group/lib/create-groups'

interface SessionState {
  questions: Question[]
  selected: Record<string, string>
  submitted: number[]
  currentGroup: number
  currentQuestion: number
  view: 'dashboard' | 'quiz' | 'review' | 'results'
  extractionError: string
  extractionIssues: string[]
  loading: boolean
  setQuestions: (questions: Question[], issues: string[]) => void
  setLoading: (loading: boolean) => void
  setExtractionError: (message: string) => void
  selectAnswer: (id: string, answer: string) => void
  startGroup: (group: number) => void
  setQuestion: (question: number) => void
  submitGroup: (group: number) => void
  showReview: (group: number) => void
  showResults: () => void
  reset: () => void
}

const initial = {
  questions: [] as Question[], selected: {} as Record<string, string>, submitted: [] as number[],
  currentGroup: 0, currentQuestion: 0, view: 'dashboard' as const, extractionError: '',
  extractionIssues: [] as string[], loading: false,
}

export const useQuizSession = create<SessionState>()(persist((set) => ({
  ...initial,
  setQuestions: (questions, extractionIssues) => set({ questions, extractionIssues, extractionError: '' }),
  setLoading: (loading) => set({ loading }),
  setExtractionError: (extractionError) => set({ extractionError }),
  selectAnswer: (id, answer) => set((state) => ({ selected: { ...state.selected, [id]: answer } })),
  startGroup: (currentGroup) => set({ currentGroup, currentQuestion: 0, view: 'quiz' }),
  setQuestion: (currentQuestion) => set({ currentQuestion }),
  submitGroup: (group) => set((state) => ({ submitted: [...new Set([...state.submitted, group])], view: 'review' })),
  showReview: (currentGroup) => set({ currentGroup, view: 'review' }),
  showResults: () => set({ view: 'results' }),
  reset: () => set(initial),
}), { name: 'fieldnotes-quiz-progress' }))

export const selectGroups = (state: SessionState) => createGroups(state.questions)
