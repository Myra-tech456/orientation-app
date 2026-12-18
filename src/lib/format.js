import data from '../data/questions.json'

export const SECTIONS = data.sections
export const QUESTIONS = data.questions
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
export const DONT_KNOW_LABEL = 'Je ne sais pas / ça dépend'

export function answerLabel(q, a) {
  if (!q || !a) return ''
  if (a.dont_know) return DONT_KNOW_LABEL
  if (q.type === 'scale') return `${a.scale} / ${q.scaleMax}`
  return (a.choices || [])
    .map((key) => {
      const option = q.options.find((o) => o.key === key)
      return option ? `${key}. ${option.label}` : key
    })
    .join(' | ')
}

export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}
