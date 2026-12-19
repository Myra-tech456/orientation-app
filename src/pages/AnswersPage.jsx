import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Button, Card, Page } from '../components/Layout'
import Countdown from '../components/Countdown'
import { SESSIONS, sessionOfQuestion } from '../data/sessions'
import { QUESTION_BY_ID, answerLabel } from '../lib/format'
import { buildRows, downloadCsv, downloadExcel } from '../lib/exportData'
import { nowMs } from '../lib/clock'

export default function AnswersPage() {
  const { user, answers } = useApp()
  const [filter, setFilter] = useState('all')
  const [, forceRender] = useState(0)

  const list = useMemo(
    () => Object.values(answers).sort((a, b) => a.question_id - b.question_id),
    [answers],
  )
  const visible = list.filter(
    (a) => filter === 'all' || sessionOfQuestion(a.question_id)?.id === Number(filter),
  )

  async function exportExcel() {
    try {
      await downloadExcel(buildRows(list), user.prenom)
    } catch {
      window.alert("L'export Excel a échoué. Utilise le bouton CSV (s'ouvre aussi dans Excel).")
    }
  }

  return (
    <Page title="Mes réponses" subtitle={`${list.length} réponse(s) enregistrée(s)`} backTo="/seances" participantNav>
      <div className="flex gap-3 mb-4">
        <Button onClick={exportExcel} disabled={list.length === 0} className="flex-1">
          ⬇️ Excel (.xlsx)
        </Button>
        <Button
          variant="secondary"
          onClick={() => downloadCsv(buildRows(list), user.prenom)}
          disabled={list.length === 0}
        >
          CSV
        </Button>
      </div>

      <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="w-full rounded-xl border-2 border-slate-300 bg-white p-3 mb-4"
      >
        <option value="all">Toutes les séances</option>
        {SESSIONS.map((s) => (
          <option key={s.id} value={s.id}>
            Séance {s.id} — {s.title}
          </option>
        ))}
      </select>

      {visible.length === 0 && <Card>Aucune réponse pour le moment.</Card>}

      <div className="space-y-3">
        {visible.map((a) => {
          const q = QUESTION_BY_ID[a.question_id]
          const session = sessionOfQuestion(a.question_id)
          const editable = nowMs() < new Date(a.locked_at).getTime()
          return (
            <Card key={a.question_id}>
              <p className="text-xs text-slate-500">
                Séance {session?.id} · Question {a.question_id}
              </p>
              <p className="font-semibold">{q.text}</p>
              <p className="mt-2 text-sm">
                <span className="font-semibold">Réponse : </span>
                {answerLabel(q, a)}
              </p>
              <p className="mt-1 text-sm">
                <span className="font-semibold">Justification : </span>
                {a.justification}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                <Countdown lockedAt={a.locked_at} onExpire={() => forceRender((n) => n + 1)} />
                {editable && (
                  <Link
                    to={`/seance/${session.id}?q=${a.question_id}`}
                    className="rounded-lg bg-indigo-600 text-white px-3 py-2 font-semibold"
                  >
                    Modifier
                  </Link>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </Page>
  )
}
