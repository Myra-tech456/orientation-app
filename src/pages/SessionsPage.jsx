import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Button, Card, Page } from '../components/Layout'
import { SESSIONS, sessionSize } from '../data/sessions'

export default function SessionsPage() {
  const { user, answers, logout, deleteData } = useApp()
  const answeredTotal = Object.keys(answers).length

  const progress = SESSIONS.map((s) => {
    let done = 0
    for (let id = s.from; id <= s.to; id += 1) if (answers[id]) done += 1
    return { ...s, done, size: sessionSize(s) }
  })
  const next = progress.find((s) => s.done < s.size)

  async function handleDelete() {
    const ok = window.confirm(
      'Supprimer définitivement toutes tes réponses et ton accès ? Cette action est irréversible.',
    )
    if (ok) {
      try {
        await deleteData()
      } catch {
        window.alert('Suppression impossible pour le moment. Réessaie plus tard.')
      }
    }
  }

  return (
    <Page title={`Bonjour ${user.prenom} `} subtitle={`${answeredTotal} / 120 questions répondues`} participantNav>
      <div className="h-3 bg-slate-200 rounded-full overflow-hidden mb-5">
        <div className="h-full bg-green-500" style={{ width: `${(answeredTotal / 120) * 100}%` }} />
      </div>

      <Link to="/resultats" className="mb-5 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 font-semibold text-primary-dark shadow-sm hover:bg-pale">
        <span>Mes résultats d’orientation</span>
        <span aria-hidden="true">Voir →</span>
      </Link>

      <div className="space-y-3">
        {progress.map((s) => {
          const complete = s.done === s.size
          const isNext = next && next.id === s.id
          return (
            <Card key={s.id} className={isNext ? 'ring-2 ring-indigo-500' : ''}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    Séance {s.id} · Questions {s.from} à {s.to}
                  </p>
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-sm text-slate-600">
                    {complete ? '✅ Terminée' : `${s.done} / ${s.size} répondues`}
                    {isNext && ' · à faire maintenant'}
                  </p>
                </div>
                <Link
                  to={`/seance/${s.id}`}
                  className={`shrink-0 rounded-xl px-4 py-2 font-semibold ${
                    complete
                      ? 'border border-indigo-300 text-indigo-700'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  {complete ? 'Revoir' : s.done > 0 ? 'Reprendre' : 'Commencer'}
                </Link>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="mt-6 space-y-3">
        <Button variant="secondary" onClick={logout} className="w-full">
          Se déconnecter
        </Button>
        <Button variant="danger" onClick={handleDelete} className="w-full">
          Supprimer mes données
        </Button>
      </div>
    </Page>
  )
}
