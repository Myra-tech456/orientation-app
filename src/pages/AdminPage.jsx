import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button, Card, Page } from '../components/Layout'
import { QUESTION_BY_ID, answerLabel, formatDate } from '../lib/format'
import { sessionOfQuestion } from '../data/sessions'
import { buildRows, downloadCsv, downloadExcel } from '../lib/exportData'
import AdminResults from './AdminResults'
import { normalizeResults, resultStatusForParticipant } from '../lib/results'

function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) setError('Email ou mot de passe incorrect.')
    setBusy(false)
  }

  return (
    <Page title="Administration">
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="username"
            className="w-full rounded-xl border-2 border-slate-300 p-3"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mot de passe"
            autoComplete="current-password"
            className="w-full rounded-xl border-2 border-slate-300 p-3"
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={busy || !email || !password} className="w-full">
            Se connecter
          </Button>
        </form>
      </Card>
    </Page>
  )
}

function AdminDashboard() {
  const [progress, setProgress] = useState([])
  const [selected, setSelected] = useState(null)
  const [resultStatuses, setResultStatuses] = useState({})
  const [resultsParticipant, setResultsParticipant] = useState(null)
  const [answers, setAnswers] = useState([])
  const [history, setHistory] = useState([])
  const [newPrenom, setNewPrenom] = useState('')
  const [issuedCode, setIssuedCode] = useState(null)
  const [error, setError] = useState('')
  const selectedRef = useRef(null)

  const loadProgress = useCallback(async () => {
    const { data, error: err } = await supabase.rpc('admin_progress')
    if (err) setError(err.message)
    else setProgress(data || [])
  }, [])

  const loadResultStatuses = useCallback(async (participants) => {
    const rows = participants || []
    if (rows.length === 0) {
      setResultStatuses({})
      return
    }
    const pairs = await Promise.all(rows.map(async (participant) => {
      try {
        const { data, error: rpcError } = await supabase.rpc('admin_get_results', {
          p_participant_id: participant.participant_id,
        })
        if (rpcError) return [participant.participant_id, null]
        return [participant.participant_id, normalizeResults(data)]
      } catch {
        return [participant.participant_id, null]
      }
    }))
    setResultStatuses(Object.fromEntries(pairs))
  }, [])

  const loadDetail = useCallback(async (participantId) => {
    if (!participantId) {
      setAnswers([])
      setHistory([])
      return
    }
    const [a, h] = await Promise.all([
      supabase.from('answers').select('*').eq('participant_id', participantId).order('question_id'),
      supabase
        .from('answer_history')
        .select('*')
        .eq('participant_id', participantId)
        .order('replaced_at', { ascending: false }),
    ])
    setAnswers(a.data || [])
    setHistory(h.data || [])
  }, [])

  useEffect(() => {
    loadResultStatuses(progress)
  }, [progress, loadResultStatuses])

  useEffect(() => {
    selectedRef.current = selected?.participant_id ?? null
    loadDetail(selectedRef.current)
  }, [selected, loadDetail])

  useEffect(() => {
    loadProgress()
    const channel = supabase
      .channel('admin-answers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'answers' }, () => {
        loadProgress()
        if (selectedRef.current) loadDetail(selectedRef.current)
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadProgress, loadDetail])

  const historyByQuestion = useMemo(() => {
    const map = {}
    for (const h of history) (map[h.question_id] ||= []).push(h)
    return map
  }, [history])

  async function createParticipant(e) {
    e.preventDefault()
    setError('')
    const { data, error: err } = await supabase.rpc('admin_create_participant', { p_prenom: newPrenom })
    if (err) {
      setError(err.message)
      return
    }
    setIssuedCode({ prenom: data.prenom, code: data.code })
    setNewPrenom('')
    loadProgress()
  }

  async function regenerate(p) {
    if (!window.confirm(`Générer un nouveau code pour ${p.prenom} ? L'ancien code ne marchera plus.`)) return
    const { data, error: err } = await supabase.rpc('admin_regenerate_code', {
      p_participant_id: p.participant_id,
    })
    if (err) setError(err.message)
    else setIssuedCode({ prenom: p.prenom, code: data.code })
  }

  async function remove(p) {
    if (!window.confirm(`Supprimer définitivement ${p.prenom} et toutes ses réponses ?`)) return
    const { error: err } = await supabase.rpc('admin_delete_participant', {
      p_participant_id: p.participant_id,
    })
    if (err) setError(err.message)
    else {
      if (selected?.participant_id === p.participant_id) setSelected(null)
      loadProgress()
    }
  }

  return (
    <Page
      title="Administration"
      subtitle="Participants, réponses et historique"
      wide
    >
      <div className="flex justify-end mb-3">
        <button type="button" onClick={() => supabase.auth.signOut()} className="text-sm underline text-slate-600">
          Se déconnecter
        </button>
      </div>

      {error && <p className="mb-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl p-3">{error}</p>}

      <Card className="mb-4">
        <h2 className="font-bold mb-2">Créer un accès</h2>
        <form onSubmit={createParticipant} className="flex gap-2">
          <input
            value={newPrenom}
            onChange={(e) => setNewPrenom(e.target.value)}
            placeholder="Prénom"
            className="flex-1 rounded-xl border-2 border-slate-300 p-3"
          />
          <Button type="submit" disabled={!newPrenom.trim()}>
            Créer
          </Button>
        </form>
        {issuedCode && (
          <div className="mt-3 rounded-xl bg-green-50 border border-green-300 p-3">
            <p className="text-sm">
              Code pour <strong>{issuedCode.prenom}</strong> — affiché une seule fois, copie-le maintenant :
            </p>
            <p className="mt-1 text-2xl font-mono font-bold tracking-widest">{issuedCode.code}</p>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(issuedCode.code)}
              className="mt-2 text-sm underline text-green-800"
            >
              Copier le code
            </button>
          </div>
        )}
      </Card>

      <Card className="mb-4 overflow-x-auto">
        <h2 className="font-bold mb-2">Participants</h2>
        {progress.length === 0 ? (
          <p className="text-slate-600">Aucun participant pour le moment.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2 pr-3">Prénom</th>
                <th className="pr-3">Progression</th>
                <th className="pr-3">Dernière activité</th>
                <th className="pr-3">Résultats</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {progress.map((p) => (
                <tr key={p.participant_id} className="border-t border-slate-200">
                  <td className="py-2 pr-3 font-semibold">{p.prenom}</td>
                  <td className="pr-3">{p.answered_count} / 120</td>
                  <td className="pr-3">{formatDate(p.last_activity) || '—'}</td>
                  <td className="pr-3">
                    {(() => {
                      const result = resultStatuses[p.participant_id]
                      const status = result
                        ? resultStatusForParticipant(p, result)
                        : Number(p.answered_count || 0) < 120
                          ? 'Incomplet'
                          : 'À préparer'
                      const style = status === 'Publié'
                        ? 'border-primary bg-pale text-primary-dark'
                        : status === 'Brouillon'
                          ? 'border-border bg-white text-ink'
                          : 'border-border bg-page text-ink'
                      return (
                        <button
                          type="button"
                          onClick={() => setResultsParticipant(p)}
                          aria-label={`Ouvrir les résultats de ${p.prenom} : ${status}`}
                          className={`min-h-10 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${style}`}
                        >
                          {status}
                        </button>
                      )
                    })()}
                  </td>
                  <td className="text-right whitespace-nowrap space-x-3">
                    <button type="button" className="text-indigo-700 underline" onClick={() => setSelected(p)}>
                      Voir
                    </button>
                    <button type="button" className="text-slate-600 underline" onClick={() => regenerate(p)}>
                      Nouveau code
                    </button>
                    <button type="button" className="text-red-600 underline" onClick={() => remove(p)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {selected && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-bold">Réponses de {selected.prenom}</h2>
            <div className="flex gap-2">
              <Button onClick={() => downloadExcel(buildRows(answers), selected.prenom)} disabled={!answers.length}>
                Excel
              </Button>
              <Button
                variant="secondary"
                onClick={() => downloadCsv(buildRows(answers), selected.prenom)}
                disabled={!answers.length}
              >
                CSV
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {answers.map((a) => {
              const q = QUESTION_BY_ID[a.question_id]
              const versions = historyByQuestion[a.question_id] || []
              return (
                <div key={a.question_id} className="border-t border-slate-200 pt-3">
                  <p className="text-xs text-slate-500">
                    Séance {sessionOfQuestion(a.question_id)?.id} · Question {a.question_id}
                    {versions.length > 0 && (
                      <span className="ml-2 rounded bg-amber-100 text-amber-800 px-2 py-0.5">
                        modifiée {versions.length} fois
                      </span>
                    )}
                  </p>
                  <p className="font-semibold">{q.text}</p>
                  <p className="text-sm mt-1">
                    <strong>Réponse :</strong> {answerLabel(q, a)}
                  </p>
                  <p className="text-sm">
                    <strong>Justification :</strong> {a.justification}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Répondu le {formatDate(a.first_answered_at)} · dernière modification {formatDate(a.updated_at)}
                  </p>
                  {versions.length > 0 && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-indigo-700">Voir l’historique</summary>
                      <ul className="mt-2 space-y-2">
                        {versions.map((v) => (
                          <li key={v.id} className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                            <p className="text-xs text-slate-500">
                              Version du {formatDate(v.answered_at)} · remplacée le {formatDate(v.replaced_at)}
                            </p>
                            <p>
                              <strong>Réponse :</strong> {answerLabel(q, v)}
                            </p>
                            <p>
                              <strong>Justification :</strong> {v.justification}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )
            })}
            {answers.length === 0 && <p className="text-slate-600">Aucune réponse pour le moment.</p>}
          </div>
        </Card>
      )}

      {resultsParticipant && (
        <AdminResults
          participant={resultsParticipant}
          onClose={() => setResultsParticipant(null)}
          onSaved={loadProgress}
        />
      )}
    </Page>
  )
}

export default function AdminPage() {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setChecking(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) {
        setIsAdmin(false)
        setChecking(false)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    supabase.rpc('is_admin').then(({ data }) => {
      setIsAdmin(!!data)
      setChecking(false)
    })
  }, [session])

  if (checking) return <Page title="Administration">Chargement…</Page>
  if (!session) return <AdminLogin />
  if (!isAdmin) {
    return (
      <Page title="Administration">
        <Card>
          <p>Ce compte n’a pas les droits d’administration.</p>
          <Button onClick={() => supabase.auth.signOut()} className="mt-3">
            Se déconnecter
          </Button>
        </Card>
      </Page>
    )
  }
  return <AdminDashboard />
}
