import type { Question, QuizGroup } from '../../question/model/types'

export function createGroups(questions: Question[], size = 20): QuizGroup[] {
  const groups: QuizGroup[] = []
  for (let i = 0; i < questions.length; i += size) {
    const chunk = questions.slice(i, i + size)
    groups.push({
      id: `group-${groups.length + 1}`,
      number: groups.length + 1,
      startQuestion: chunk[0].originalNumber,
      endQuestion: chunk[chunk.length - 1].originalNumber,
      questions: chunk,
    })
  }
  return groups
}
