import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button, Card, Page } from '../components/Layout'
import { QUESTION_BY_ID, answerLabel, formatDate } from '../lib/format'
import { sessionOfQuestion } from '../data/sessions'
import { buildRows, downloadCsv, downloadExcel } from '../lib/exportData'
import AdminResults from './AdminResults'
import { normalizeResults, resultStatusForParticipant } from '../lib/results'

const ADMIN_SECTIONS = [
  { id: 'participants', label: 'Participants', description: 'Accès et codes' },
  { id: 'answers', label: 'Réponses', description: 'Consulter les réponses' },
  { id: 'results', label: 'Résultats', description: 'Préparer et publier' },
]

function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) setError('Email ou mot de passe incorrect.')
    setBusy(false)
  }

  return (
    <Page title="Administration">
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <label className="block font-semibold" htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            className="w-full rounded-xl border border-border p-3"
          />
          <label className="block font-semibold" htmlFor="admin-password">Mot de passe</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="w-full rounded-xl border border-border p-3"
          />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={busy || !email || !password} className="w-full">
            {busy ? 'Connexion…' : 'Se connecter'}
          </Button>
        </form>
      </Card>
    </Page>
  )
}

function AdminNavigation({ activeSection, onSelect, menuOpen, onClose }) {
  function sectionLinks(mobile = false) {
    return ADMIN_SECTIONS.map((section) => {
      const active = activeSection === section.id
      return (
        <button
          key={section.id}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={() => {
            onSelect(section.id)
            if (mobile) onClose()
          }}
          className={`block min-h-14 w-full rounded-xl px-4 py-3 text-left transition ${
            active ? 'bg-primary text-white' : 'text-ink hover:bg-pale'
          }`}
        >
          <span className="block font-semibold">{section.label}</span>
          <span className={`mt-0.5 block text-xs ${active ? 'text-white/80' : 'text-ink/70'}`}>
            {section.description}
          </span>
        </button>
      )
    })
  }

  return (
    <>
      <aside className="hidden lg:sticky lg:top-5 lg:block lg:self-start">
        <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
          <h2 className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wide text-ink">Administration</h2>
          <nav aria-label="Menu d’administration" className="space-y-1">
            {sectionLinks()}
          </nav>
        </div>
      </aside>

      {menuOpen && (
        <div id="admin-mobile-navigation" className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={onClose}
            className="absolute inset-0 h-full w-full bg-slate-950/60"
          />
          <aside role="dialog" aria-modal="true" aria-label="Menu d’administration" className="relative z-10 flex h-full w-[min(86vw,360px)] flex-col border-r border-border bg-page p-5 shadow-2xl">
            <div className="mb-5 flex items-start justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink">Administration</p>
                <p className="mt-1 text-lg font-bold text-primary-dark">{ADMIN_SECTIONS.find((section) => section.id === activeSection)?.label}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Fermer le menu" className="min-h-11 min-w-11 rounded-lg text-2xl text-ink hover:bg-pale">×</button>
            </div>
            <nav aria-label="Menu d’administration" className="space-y-2">
              {sectionLinks(true)}
            </nav>
          </aside>
        </div>
      )}
    </>
  )
}

function ResultStatusBadge({ participant, result }) {
  const status = resultStatusForParticipant(participant, result)
  const style = status === 'Publié'
    ? 'border-primary bg-pale text-primary-dark'
    : status === 'Brouillon'
      ? 'border-border bg-white text-ink'
      : 'border-border bg-page text-ink'
  return <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${style}`}>{status}</span>
}

function ParticipantPicker({ participants, onSelect, mode, resultStatuses = {} }) {
  if (!participants.length) return <Card>Aucun participant pour le moment.</Card>

  return (
    <div className="space-y-3">
      {participants.map((participant) => (
        <Card key={participant.participant_id} className="!p-3 sm:!p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="font-bold text-ink">{participant.prenom}</h3>
              <p className="mt-1 text-sm text-ink">
                {participant.answered_count} / 120 réponses
                {participant.last_activity ? ` · activité ${formatDate(participant.last_activity)}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'results' && <ResultStatusBadge participant={participant} result={resultStatuses[participant.participant_id]} />}
              <Button onClick={() => onSelect(participant)} className="!min-h-11 !py-2">
                {mode === 'answers' ? 'Voir les réponses' : 'Ouvrir la fiche'}
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

function AnswerDetail({ participant, answers, historyByQuestion, loading, onBack }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" onClick={onBack} className="mb-2 min-h-10 text-sm font-semibold text-primary underline underline-offset-2">← Retour à la liste</button>
          <h2 className="text-xl font-bold text-ink">Réponses de {participant.prenom}</h2>
          <p className="text-sm text-ink">{answers.length} / 120 réponses enregistrées</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => downloadExcel(buildRows(answers), participant.prenom)} disabled={!answers.length}>Excel</Button>
          <Button variant="secondary" onClick={() => downloadCsv(buildRows(answers), participant.prenom)} disabled={!answers.length}>CSV</Button>
        </div>
      </div>

      <Card>
        {loading ? (
          <p role="status">Chargement des réponses…</p>
        ) : answers.length === 0 ? (
          <p>Aucune réponse enregistrée.</p>
        ) : (
          <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1" tabIndex="0" aria-label={`Réponses de ${participant.prenom}`}>
            {answers.map((answer) => {
              const question = QUESTION_BY_ID[answer.question_id]
              const versions = historyByQuestion[answer.question_id] || []
              return (
                <article key={answer.question_id} className="border-b border-border pb-3 last:border-0">
                  <p className="text-xs text-ink">
                    Séance {sessionOfQuestion(answer.question_id)?.id} · Question {answer.question_id}
                    {versions.length > 0 && <span className="ml-2 rounded bg-pale px-2 py-0.5 text-primary-dark">modifiée {versions.length} fois</span>}
                  </p>
                  <p className="mt-1 font-semibold text-ink">{question?.text || `Question ${answer.question_id}`}</p>
                  <p className="mt-1 text-sm text-ink"><strong>Réponse :</strong> {answerLabel(question, answer)}</p>
                  <p className="text-sm text-ink"><strong>Justification :</strong> {answer.justification}</p>
                  <p className="mt-1 text-xs text-ink">Répondu le {formatDate(answer.first_answered_at)} · dernière modification {formatDate(answer.updated_at)}</p>
                  {versions.length > 0 && (
                    <details className="mt-2 text-sm">
                      <summary className="min-h-10 cursor-pointer py-2 font-semibold text-primary-dark">Voir l’historique</summary>
                      <ul className="space-y-2">
                        {versions.map((version) => (
                          <li key={version.id} className="rounded-lg border border-border bg-page p-3">
                            <p className="text-xs text-ink">Version du {formatDate(version.answered_at)} · remplacée le {formatDate(version.replaced_at)}</p>
                            <p><strong>Réponse :</strong> {answerLabel(question, version)}</p>
                            <p><strong>Justification :</strong> {version.justification}</p>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

function ParticipantsView({ progress, newPrenom, setNewPrenom, createParticipant, issuedCode, setIssuedCode, regenerate, remove }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-ink">Participants</h2>
        <p className="text-sm text-ink">Crée les accès, consulte la progression et régénère les codes.</p>
      </div>
      <Card>
        <h3 className="mb-2 font-bold text-ink">Créer un accès</h3>
        <form onSubmit={createParticipant} className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="new-participant-prenom">Prénom du participant</label>
          <input
            id="new-participant-prenom"
            value={newPrenom}
            onChange={(event) => setNewPrenom(event.target.value)}
            placeholder="Prénom"
            className="min-h-12 flex-1 rounded-xl border border-border p-3"
          />
          <Button type="submit" disabled={!newPrenom.trim()}>Générer le code</Button>
        </form>
        {issuedCode && (
          <div className="mt-3 rounded-xl border border-border bg-pale p-3">
            <p className="text-sm text-ink">Code pour <strong>{issuedCode.prenom}</strong> — copie-le maintenant :</p>
            <p className="mt-1 break-all font-mono text-2xl font-bold tracking-widest text-primary-dark">{issuedCode.code}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" onClick={() => navigator.clipboard.writeText(issuedCode.code)} className="min-h-10 font-semibold text-primary-dark underline">Copier le code</button>
              <button type="button" onClick={() => setIssuedCode(null)} className="min-h-10 font-semibold text-ink underline">Masquer</button>
            </div>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <h3 className="mb-2 font-bold text-ink">Liste des participants</h3>
        {progress.length === 0 ? (
          <p>Aucun participant pour le moment.</p>
        ) : (
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="text-left text-ink">
                <th className="py-2 pr-3">Prénom</th>
                <th className="pr-3">Progression</th>
                <th className="pr-3">Dernière activité</th>
                <th className="pr-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {progress.map((participant) => (
                <tr key={participant.participant_id} className="border-t border-border">
                  <td className="py-3 pr-3 font-semibold">{participant.prenom}</td>
                  <td className="pr-3">{participant.answered_count} / 120</td>
                  <td className="pr-3">{formatDate(participant.last_activity) || '—'}</td>
                  <td className="space-x-3 whitespace-nowrap pr-3">
                    <button type="button" className="min-h-10 font-semibold text-primary-dark underline" onClick={() => regenerate(participant)}>Nouveau code</button>
                    <button type="button" className="min-h-10 font-semibold text-red-700 underline" onClick={() => remove(participant)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

function AdminDashboard() {
  const [progress, setProgress] = useState([])
  const [resultStatuses, setResultStatuses] = useState({})
  const [activeSection, setActiveSection] = useState('participants')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [answerParticipant, setAnswerParticipant] = useState(null)
  const [resultsParticipant, setResultsParticipant] = useState(null)
  const [answers, setAnswers] = useState([])
  const [history, setHistory] = useState([])
  const [answersLoading, setAnswersLoading] = useState(false)
  const [newPrenom, setNewPrenom] = useState('')
  const [issuedCode, setIssuedCode] = useState(null)
  const [error, setError] = useState('')
  const answerParticipantRef = useRef(null)

  const loadProgress = useCallback(async () => {
    const { data, error: rpcError } = await supabase.rpc('admin_progress')
    if (rpcError) setError(rpcError.message)
    else setProgress(data || [])
  }, [])

  const loadResultStatuses = useCallback(async (participants) => {
    if (!participants?.length) {
      setResultStatuses({})
      return
    }
    const pairs = await Promise.all(participants.map(async (participant) => {
      try {
        const { data, error: rpcError } = await supabase.rpc('admin_get_results', {
          p_participant_id: participant.participant_id,
        })
        return [participant.participant_id, rpcError ? null : normalizeResults(data)]
      } catch {
        return [participant.participant_id, null]
      }
    }))
    setResultStatuses(Object.fromEntries(pairs))
  }, [])

  const loadAnswerDetail = useCallback(async (participantId) => {
    if (!participantId) {
      setAnswers([])
      setHistory([])
      setAnswersLoading(false)
      return
    }
    setAnswersLoading(true)
    const [answersResult, historyResult] = await Promise.all([
      supabase.from('answers').select('*').eq('participant_id', participantId).order('question_id'),
      supabase.from('answer_history').select('*').eq('participant_id', participantId).order('replaced_at', { ascending: false }),
    ])
    if (answersResult.error) setError(answersResult.error.message)
    else setAnswers(answersResult.data || [])
    if (historyResult.error) setError(historyResult.error.message)
    else setHistory(historyResult.data || [])
    setAnswersLoading(false)
  }, [])

  useEffect(() => {
    loadResultStatuses(progress)
  }, [progress, loadResultStatuses])

  useEffect(() => {
    const participantId = answerParticipant?.participant_id ?? null
    answerParticipantRef.current = participantId
    loadAnswerDetail(participantId)
  }, [answerParticipant, loadAnswerDetail])

  useEffect(() => {
    loadProgress()
    const channel = supabase
      .channel('admin-answers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'answers' }, () => {
        loadProgress()
        if (answerParticipantRef.current) loadAnswerDetail(answerParticipantRef.current)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [loadProgress, loadAnswerDetail])

  const historyByQuestion = useMemo(() => {
    const map = {}
    for (const item of history) (map[item.question_id] ||= []).push(item)
    return map
  }, [history])

  function selectSection(section) {
    setActiveSection(section)
    setAnswerParticipant(null)
    setResultsParticipant(null)
    setError('')
  }

  async function createParticipant(event) {
    event.preventDefault()
    setError('')
    const { data, error: rpcError } = await supabase.rpc('admin_create_participant', { p_prenom: newPrenom })
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    setIssuedCode({ prenom: data.prenom, code: data.code })
    setNewPrenom('')
    loadProgress()
  }

  async function regenerate(participant) {
    if (!window.confirm(`Générer un nouveau code pour ${participant.prenom} ? L'ancien code ne marchera plus.`)) return
    const { data, error: rpcError } = await supabase.rpc('admin_regenerate_code', {
      p_participant_id: participant.participant_id,
    })
    if (rpcError) setError(rpcError.message)
    else setIssuedCode({ prenom: participant.prenom, code: data.code })
  }

  async function remove(participant) {
    if (!window.confirm(`Supprimer définitivement ${participant.prenom} et toutes ses réponses ?`)) return
    const { error: rpcError } = await supabase.rpc('admin_delete_participant', {
      p_participant_id: participant.participant_id,
    })
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    if (answerParticipant?.participant_id === participant.participant_id) setAnswerParticipant(null)
    if (resultsParticipant?.participant_id === participant.participant_id) setResultsParticipant(null)
    loadProgress()
  }

  const activeLabel = ADMIN_SECTIONS.find((section) => section.id === activeSection)?.label || 'Participants'

  return (
    <Page title="Administration" subtitle="Participants, réponses et résultats" wide>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="admin-mobile-navigation"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-11 items-center gap-3 rounded-xl border border-border bg-white px-4 py-2 font-semibold text-ink shadow-sm lg:hidden"
        >
          <span aria-hidden="true" className="text-xl">☰</span> Menu <span className="text-primary">· {activeLabel}</span>
        </button>
        <div className="hidden lg:block" aria-hidden="true" />
        <button type="button" onClick={() => supabase.auth.signOut()} className="min-h-11 text-sm font-semibold text-ink underline">
          Se déconnecter
        </button>
      </div>

      {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">{error}</p>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <AdminNavigation
          activeSection={activeSection}
          onSelect={selectSection}
          menuOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <div className="min-w-0">
          {activeSection === 'participants' && (
            <ParticipantsView
              progress={progress}
              newPrenom={newPrenom}
              setNewPrenom={setNewPrenom}
              createParticipant={createParticipant}
              issuedCode={issuedCode}
              setIssuedCode={setIssuedCode}
              regenerate={regenerate}
              remove={remove}
            />
          )}

          {activeSection === 'answers' && (
            answerParticipant ? (
              <AnswerDetail
                participant={answerParticipant}
                answers={answers}
                historyByQuestion={historyByQuestion}
                loading={answersLoading}
                onBack={() => setAnswerParticipant(null)}
              />
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-ink">Réponses</h2>
                  <p className="text-sm text-ink">Choisis un participant pour consulter ses réponses.</p>
                </div>
                <ParticipantPicker participants={progress} mode="answers" onSelect={setAnswerParticipant} />
              </div>
            )
          )}

          {activeSection === 'results' && (
            resultsParticipant ? (
              <AdminResults
                participant={resultsParticipant}
                onClose={() => setResultsParticipant(null)}
                onSaved={loadProgress}
              />
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-ink">Résultats</h2>
                  <p className="text-sm text-ink">Choisis un participant pour préparer, enregistrer ou publier sa fiche.</p>
                </div>
                <ParticipantPicker
                  participants={progress}
                  mode="results"
                  resultStatuses={resultStatuses}
                  onSelect={setResultsParticipant}
                />
              </div>
            )
          )}
        </div>
      </div>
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
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession)
      if (!currentSession) {
        setIsAdmin(false)
        setChecking(false)
      }
    })
    return () => subscription.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    supabase.rpc('is_admin').then(({ data, error: rpcError }) => {
      setIsAdmin(!rpcError && !!data)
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
          <Button onClick={() => supabase.auth.signOut()} className="mt-3">Se déconnecter</Button>
        </Card>
      </Page>
    )
  }
  return <AdminDashboard />
}
