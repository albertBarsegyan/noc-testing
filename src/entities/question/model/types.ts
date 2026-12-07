export interface Question {
  id: string
  originalNumber: number
  question: string
  correctAnswer: string
  explanation?: string
  sourceReference: string
  options?: string[]
  verificationNeeded?: boolean
}

export interface QuizGroup {
  id: string
  number: number
  startQuestion: number
  endQuestion: number
  questions: Question[]
}

export type GroupStatus = 'not-started' | 'in-progress' | 'completed'
