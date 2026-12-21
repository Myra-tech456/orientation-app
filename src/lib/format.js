import data from '../data/questions.json'

export const SECTIONS = data.sections
export const QUESTIONS = data.questions
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
export const DONT_KNOW_LABEL = 'Je ne sais pas / ça dépend'

export function answerLabel(q, a) {
  if (!q || !a) return ''
  if (a.dont_know) return DONT_KNOW_LABEL
  if (q.type === 'scale') return `${a.scale} / ${q.scaleMax}`
  if (q.type === 'ranking') {
    const choices = a.choices || []
    const complete =
      choices.length === q.options.length &&
      new Set(choices).size === q.options.length &&
      q.options.every((option) => choices.includes(option.key))
    const labels = choices.map((key) => q.options.find((option) => option.key === key)?.label || key)
    if (!complete) {
      const previousSalaryAnswers = {
        A: "faible : d'autres critères passent avant",
        B: 'moyenne : le salaire doit être correct, sans être prioritaire',
        C: 'importante : souhait d’une rémunération confortable',
        D: 'très importante : le potentiel de rémunération pèsera fortement dans le choix',
      }
      if (choices.length === 1 && previousSalaryAnswers[choices[0]]) {
        return `Ancienne réponse sur le salaire : ${previousSalaryAnswers[choices[0]]}`
      }
      return labels.length ? `Ancienne réponse : ${labels.join(' | ')}` : 'Classement incomplet'
    }
    return labels.map((label, index) => `${index + 1}. ${label}`).join(' → ')
  }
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
