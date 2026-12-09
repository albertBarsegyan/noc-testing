import { z } from 'zod'
import type { Question } from '../../../entities/question/model/types'

const bankSchema = z.object({
  source: z.string(),
  totalQuestions: z.number().int().positive(),
  groupSize: z.number().int().positive(),
  groups: z.array(z.object({
    id: z.string(), groupNumber: z.number().int().positive(), startQuestion: z.number().int().positive(),
    endQuestion: z.number().int().positive(), questionIds: z.array(z.string()),
  })),
  questions: z.array(z.object({
    id: z.string(), originalNumber: z.number().int().positive(), question: z.string().min(1),
    options: z.array(z.string().min(1)).length(4), correctAnswer: z.string().min(1),
    explanation: z.string().optional(), sourceReference: z.string().optional(),
  })),
})

const normalize = (value: string) => value.normalize('NFKC').replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().toLocaleLowerCase()

export async function loadQuestionBank(extracted: Question[]) {
  const response = await fetch('/docs/questions.json')
  if (!response.ok) throw new Error(`Could not load questions.json (${response.status}).`)
  const parsed = bankSchema.safeParse(await response.json())
  if (!parsed.success) throw new Error(`questions.json has invalid data: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`)
  const bank = parsed.data
  if (bank.totalQuestions !== bank.questions.length) throw new Error(`questions.json declares ${bank.totalQuestions} questions but contains ${bank.questions.length}.`)
  if (new Set(bank.questions.map((question) => question.id)).size !== bank.questions.length) throw new Error('questions.json contains duplicate question IDs.')
  if (new Set(bank.questions.map((question) => question.originalNumber)).size !== bank.questions.length) throw new Error('questions.json contains duplicate original question numbers.')

  const byNumber = new Map(bank.questions.map((question) => [question.originalNumber, question]))
  const issues: string[] = []
  const merged = extracted.map((sourceQuestion) => {
    const quizQuestion = byNumber.get(sourceQuestion.originalNumber)
    if (!quizQuestion) {
      issues.push(`Q${sourceQuestion.originalNumber} is in the PDF but missing from questions.json.`)
      return { ...sourceQuestion, verificationNeeded: true }
    }
    const optionCopies = new Set(quizQuestion.options.map(normalize))
    const correctCount = quizQuestion.options.filter((option) => normalize(option) === normalize(quizQuestion.correctAnswer)).length
    const mismatch = normalize(sourceQuestion.question) !== normalize(quizQuestion.question)
      || normalize(sourceQuestion.correctAnswer) !== normalize(quizQuestion.correctAnswer)
      || optionCopies.size !== 4 || correctCount !== 1
    if (mismatch) issues.push(`Q${sourceQuestion.originalNumber} does not fully match its PDF source or has invalid options; verify it before use.`)
    return {
      ...sourceQuestion,
      options: quizQuestion.options,
      explanation: quizQuestion.explanation ?? sourceQuestion.explanation,
      sourceReference: quizQuestion.sourceReference ?? sourceQuestion.sourceReference,
      verificationNeeded: mismatch,
    }
  })
  for (const item of bank.questions) {
    if (!extracted.some((question) => question.originalNumber === item.originalNumber)) {
      // Questions added after the source PDF are supplemental practice items.
      // They carry their own choices and can be included directly in the quiz.
      if (item.originalNumber > Math.max(...extracted.map((question) => question.originalNumber))) {
        merged.push({ ...item, sourceReference: item.sourceReference ?? 'Supplemental question bank', verificationNeeded: false })
      } else {
        issues.push(`Q${item.originalNumber} is in questions.json but was not extracted from the PDF.`)
      }
    }
  }
  for (const group of bank.groups) {
    const expectedIds = bank.questions.filter((question) => question.originalNumber >= group.startQuestion && question.originalNumber <= group.endQuestion).map((question) => question.id)
    if (expectedIds.length !== group.questionIds.length || expectedIds.some((id, index) => id !== group.questionIds[index])) {
      issues.push(`Group ${group.groupNumber} membership does not match its question range in questions.json.`)
    }
  }
  const groupedIds = bank.groups.flatMap((group) => group.questionIds)
  if (groupedIds.length !== bank.questions.length || new Set(groupedIds).size !== groupedIds.length
    || bank.questions.some((question) => !groupedIds.includes(question.id))) {
    issues.push('Group definitions do not cover every question exactly once.')
  }
  return { questions: merged, issues }
}
