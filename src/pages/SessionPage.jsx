import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Card, Page } from '../components/Layout'
import QuestionForm from '../components/QuestionForm'
import { SESSIONS } from '../data/sessions'
import { QUESTIONS } from '../lib/format'

export default function SessionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { answers, saveAnswer } = useApp()

  const session = SESSIONS.find((s) => s.id === Number(id))
  const list = session ? QUESTIONS.filter((q) => q.id >= session.from && q.id <= session.to) : []

  const [index, setIndex] = useState(() => {
    const target = Number(params.get('q'))
    const fromParam = list.findIndex((q) => q.id === target)
    if (fromParam >= 0) return fromParam
    const firstUnanswered = list.findIndex((q) => !answers[q.id])
    return firstUnanswered >= 0 ? firstUnanswered : 0
  })
  const [done, setDone] = useState(false)

  if (!session) return <Navigate to="/seances" replace />

  if (done) {
    const answered = list.filter((q) => answers[q.id]).length
    return (
      <Page title={`Séance ${session.id} terminée 🎉`} subtitle={session.title} participantNav>
        <Card>
          <p className="text-lg font-semibold">Bravo, tu as répondu à {answered} question(s) sur {list.length}.</p>
          <p className="mt-2 text-slate-700">
            Tu peux encore modifier chaque réponse pendant 24 h après l’avoir validée, depuis « Mes
            réponses ».
          </p>
          <div className="mt-4 space-y-3">
            <Link to="/seances" className="block text-center rounded-xl bg-indigo-600 text-white py-3 font-semibold">
              Retour aux séances
            </Link>
            <Link
              to="/mes-reponses"
              className="block text-center rounded-xl border-2 border-indigo-600 text-indigo-700 py-3 font-semibold"
            >
              Voir mes réponses
            </Link>
          </div>
        </Card>
      </Page>
    )
  }

  const question = list[index]

  function next() {
    window.scrollTo({ top: 0 })
    if (index < list.length - 1) setIndex(index + 1)
    else setDone(true)
  }

  function prev() {
    window.scrollTo({ top: 0 })
    if (index > 0) setIndex(index - 1)
    else navigate('/seances')
  }

  return (
    <Page title={`Séance ${session.id} · ${session.title}`} backTo="/seances" participantNav>
      <QuestionForm
        key={question.id}
        question={question}
        saved={answers[question.id]}
        position={index + 1}
        total={list.length}
        isFirst={index === 0}
        isLast={index === list.length - 1}
        onSave={saveAnswer}
        onPrev={prev}
        onNext={next}
      />
    </Page>
  )
}
