import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Question } from '../../../entities/question/model/types'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

function pageLines(items: { str?: string; transform?: number[] }[]): string[] {
  const rows = new Map<number, string[]>()
  for (const item of items) {
    const text = item.str?.trim()
    if (!text) continue
    const y = Math.round(item.transform?.[5] ?? 0)
    const row = rows.get(y) ?? []
    row.push(text)
    rows.set(y, row)
  }
  return [...rows.entries()]
    .sort(([a], [b]) => b - a)
    .map(([, parts]) => parts.join(' ').replace(/\s+/g, ' ').trim())
}

export async function extractQuestionsFromPdf(url = '/docs/questions.pdf') {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load the source PDF (${response.status}).`)
  const data = new Uint8Array(await response.arrayBuffer())
  const pdf = await pdfjs.getDocument({ data }).promise
  const lines: string[] = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    lines.push(...pageLines(content.items as { str?: string; transform?: number[] }[]))
  }
  const questions: Question[] = []
  const issues: string[] = []
  let current: { number: number; text: string[]; answer: string[]; explanation: string[]; part: 'question' | 'answer' | 'explanation' } | undefined
  const save = () => {
    if (!current) return
    const question = current.text.join(' ').replace(/\s+/g, ' ').trim()
    const answer = current.answer.join(' ').replace(/\s+/g, ' ').trim()
    const explanation = current.explanation.join(' ').replace(/\s+/g, ' ').trim()
    if (!question || !answer) {
      issues.push(`Question ${current.number} is missing ${!question ? 'question text' : 'a clearly labeled answer'}.`)
    }
    questions.push({
      id: `q-${current.number}`,
      originalNumber: current.number,
      question,
      correctAnswer: answer,
      explanation: explanation || undefined,
      sourceReference: `docs/questions.pdf · Q${current.number}`,
      verificationNeeded: !question || !answer,
    })
  }
  for (const line of lines) {
    const start = line.match(/^Q\s*(\d+)\.\s*(.*)$/i)
    if (start) {
      save()
      current = { number: Number(start[1]), text: [start[2]], answer: [], explanation: [], part: 'question' }
      continue
    }
    if (!current) continue
    const answer = line.match(/^Answer:\s*(.*)$/i)
    const explanation = line.match(/^Explanation:\s*(.*)$/i)
    if (answer) {
      current.part = 'answer'
      current.answer.push(answer[1])
    } else if (explanation) {
      current.part = 'explanation'
      current.explanation.push(explanation[1])
    } else if (/^\d+\.\s+[^\d]/.test(line) || /^100 Practice Questions/.test(line)
      || /^Phase 1\b/.test(line) || /^Page \d+\b/.test(line) || /^Coverage:/.test(line)
      || /^Training format$/.test(line) || /^Suggested use$/.test(line)
      || /^Revision reminders$/.test(line) || /^•\s/.test(line)) {
      continue
    } else if (current.part === 'question') current.text.push(line)
    else if (current.part === 'answer') current.answer.push(line)
    else current.explanation.push(line)
  }
  save()

  if (questions.length === 0) throw new Error('PDF text was extracted, but no numbered questions were found.')
  const numbers = questions.map((question) => question.originalNumber)
  const missing = Array.from({ length: Math.max(...numbers) }, (_, index) => index + 1).filter((number) => !numbers.includes(number))
  for (const number of missing) issues.push(`Question ${number} was not found in the PDF.`)
  const duplicates = numbers.filter((number, index) => numbers.indexOf(number) !== index)
  for (const number of new Set(duplicates)) issues.push(`Question ${number} appears more than once in the extracted text.`)
  return { questions, issues, pageCount: pdf.numPages }
}
