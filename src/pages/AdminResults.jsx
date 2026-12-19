import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { answerLabel, formatDate, QUESTION_BY_ID } from '../lib/format'
import { normalizeResults } from '../lib/results'
import { Button, Card } from '../components/Layout'

function blankItem() {
  return { title: '', why: '', link: '' }
}

function AnswerReadOnly({ participantId }) {
  const [answers, setAnswers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    supabase.from('answers').select('question_id, choices, scale, dont_know, justification, first_answered_at, updated_at')
      .eq('participant_id', participantId).order('question_id')
      .then(({ data, error: queryError }) => {
        if (!active) return
        if (queryError) setError(queryError.message)
        else setAnswers(data || [])
        setLoading(false)
      })
    return () => { active = false }
  }, [participantId])

  return (
    <section aria-labelledby="participant-answers-title" className="min-w-0">
      <h3 id="participant-answers-title" className="mb-3 text-lg font-bold text-ink">Réponses (lecture seule)</h3>
      <div className="max-h-[68vh] space-y-3 overflow-y-auto rounded-xl border border-border bg-page p-3" tabIndex="0" aria-label="Réponses du participant, panneau défilant">
        {loading && <p role="status">Chargement des réponses…</p>}
        {error && <p role="alert" className="text-red-700">Impossible de charger les réponses : {error}</p>}
        {!loading && !error && answers.length === 0 && <p>Aucune réponse enregistrée.</p>}
        {answers.map((answer) => {
          const question = QUESTION_BY_ID[answer.question_id]
          return (
            <article key={answer.question_id} className="rounded-xl border border-border bg-white p-3">
              <p className="text-xs text-ink">Question {answer.question_id} / 120</p>
              <p className="mt-1 font-semibold text-ink">{question?.text || `Question ${answer.question_id}`}</p>
              <p className="mt-2 text-sm text-ink"><strong>Réponse :</strong> {answerLabel(question, answer)}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink"><strong>Justification :</strong> {answer.justification}</p>
              <p className="mt-2 text-xs text-ink">Dernière modification : {formatDate(answer.updated_at) || '—'}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function RecommendationList({ label, entries, onChange }) {
  function update(index, field, value) {
    onChange(entries.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item))
  }

  return (
    <section className="space-y-3" aria-label={label}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-ink">{label}</h3>
        <Button onClick={() => onChange([...entries, blankItem()])} className="!min-h-11 !px-3 !py-2">Ajouter</Button>
      </div>
      {entries.length === 0 && <p className="text-sm text-ink">Aucune proposition ajoutée.</p>}
      {entries.map((item, index) => (
        <fieldset key={`${label}-${index}`} className="space-y-2 rounded-xl border border-border bg-page p-3">
          <legend className="px-1 text-sm font-semibold text-ink">{label} {index + 1}</legend>
          <label className="block text-sm font-semibold text-ink" htmlFor={`${label}-${index}-title`}>Titre</label>
          <input id={`${label}-${index}-title`} value={item.title || ''} onChange={(event) => update(index, 'title', event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-white p-3 text-ink" />
          <label className="block text-sm font-semibold text-ink" htmlFor={`${label}-${index}-why`}>Pourquoi cette piste ?</label>
          <textarea id={`${label}-${index}-why`} rows={3} value={item.why || ''} onChange={(event) => update(index, 'why', event.target.value)} className="w-full rounded-lg border border-border bg-white p-3 text-ink" />
          <label className="block text-sm font-semibold text-ink" htmlFor={`${label}-${index}-link`}>Lien (facultatif)</label>
          <input id={`${label}-${index}-link`} type="url" inputMode="url" placeholder="https://…" value={item.link || ''} onChange={(event) => update(index, 'link', event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-white p-3 text-ink" />
          <button type="button" onClick={() => onChange(entries.filter((_, itemIndex) => itemIndex !== index))} className="min-h-11 rounded-lg border border-border bg-white px-3 py-2 font-semibold text-ink hover:bg-pale">Supprimer {label.toLowerCase()}</button>
        </fieldset>
      ))}
    </section>
  )
}

export default function AdminResults({ participant, onClose, onSaved }) {
  const [jobs, setJobs] = useState([])
  const [formations, setFormations] = useState([])
  const [comment, setComment] = useState('')
  const [privateNote, setPrivateNote] = useState('')
  const [published, setPublished] = useState(false)
  const [publishedAt, setPublishedAt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_get_results', { p_participant_id: participant.participant_id })
      if (rpcError) throw rpcError
      const result = normalizeResults(data)
      setJobs(result.jobs.map(({ title = '', why = '', link = '' }) => ({ title, why, link })))
      setFormations(result.formations.map(({ title = '', why = '', link = '' }) => ({ title, why, link })))
      setComment(result.comment)
      setPrivateNote(result.private_note)
      setPublished(result.published)
      setPublishedAt(result.published_at)
    } catch (err) {
      setError(err.message || 'Impossible de charger cette fiche de résultats.')
    } finally {
      setLoading(false)
    }
  }, [participant.participant_id])

  useEffect(() => { load() }, [load])

  async function callRpc(name, args) {
    const { data, error: rpcError } = await supabase.rpc(name, args)
    if (rpcError) throw rpcError
    if (data && typeof data === 'object' && data.ok === false) throw new Error(data.error || `Erreur lors de ${name}`)
    return data
  }

  async function saveDraft() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await callRpc('admin_save_results', {
        p_participant_id: participant.participant_id,
        p_jobs: jobs.map(({ title, why, link }) => ({ title, why, link })),
        p_formations: formations.map(({ title, why, link }) => ({ title, why, link })),
        p_comment: comment,
        p_private_note: privateNote,
      })
      setNotice('Brouillon enregistré.')
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Impossible d’enregistrer le brouillon.')
    } finally {
      setBusy(false)
    }
  }

  async function publishResults() {
    const confirmed = window.confirm(`Publier les résultats de ${participant.prenom} ? Le participant pourra les consulter dans son espace.`)
    if (!confirmed) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await callRpc('admin_save_results', {
        p_participant_id: participant.participant_id,
        p_jobs: jobs.map(({ title, why, link }) => ({ title, why, link })),
        p_formations: formations.map(({ title, why, link }) => ({ title, why, link })),
        p_comment: comment,
        p_private_note: privateNote,
      })
      await callRpc('admin_publish_results', { p_participant_id: participant.participant_id, p_publish: true })
      setPublished(true)
      setPublishedAt(new Date().toISOString())
      setNotice('Résultats publiés.')
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Impossible de publier les résultats.')
    } finally {
      setBusy(false)
    }
  }

  async function unpublishResults() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await callRpc('admin_publish_results', { p_participant_id: participant.participant_id, p_publish: false })
      setPublished(false)
      setNotice('Publication retirée. La fiche reste enregistrée en brouillon.')
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Impossible de retirer la publication.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mb-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-results-title" className="text-xl font-bold text-ink">Résultats de {participant.prenom}</h2>
          <p className="mt-1 text-sm text-ink">{published ? `Publié${publishedAt ? ` le ${formatDate(publishedAt)}` : ''}` : 'Brouillon non publié'}</p>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg border border-border bg-white px-3 py-2 font-semibold text-ink hover:bg-pale">Fermer la fiche</button>
      </div>

      {loading && <p role="status" className="mb-3">Chargement de la fiche…</p>}
      {error && (
        <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
          <p>{error}</p>
          <button type="button" onClick={load} className="mt-2 min-h-11 rounded-lg border border-border bg-white px-3 py-2 font-semibold text-ink">Réessayer</button>
        </div>
      )}
      {notice && <p role="status" aria-live="polite" className="mb-3 rounded-xl border border-border bg-pale p-3 text-primary-dark">{notice}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <AnswerReadOnly participantId={participant.participant_id} />
          <section aria-label="Édition des résultats" className="min-w-0 space-y-5">
            <RecommendationList label="Métiers à envisager" entries={jobs} onChange={setJobs} />
            <RecommendationList label="Formations à rechercher" entries={formations} onChange={setFormations} />
            <div>
              <label htmlFor="results-comment" className="mb-1 block font-semibold text-ink">Commentaire personnel (visible par le participant)</label>
              <textarea id="results-comment" rows={5} value={comment} onChange={(event) => setComment(event.target.value)} className="w-full rounded-xl border border-border bg-white p-3 text-ink" />
            </div>
            <div>
              <label htmlFor="results-private-note" className="mb-1 block font-semibold text-ink">Note privée (visible uniquement par moi)</label>
              <textarea id="results-private-note" rows={4} value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} className="w-full rounded-xl border border-border bg-white p-3 text-ink" />
            </div>
            <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap">
              <Button onClick={saveDraft} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le brouillon'}</Button>
              {!published ? (
                <Button onClick={publishResults} disabled={busy} className="!bg-primary-dark">{busy ? 'Publication…' : 'Publier les résultats'}</Button>
              ) : (
                <Button variant="secondary" onClick={unpublishResults} disabled={busy}>Retirer la publication</Button>
              )}
            </div>
          </section>
        </div>
      )}
    </Card>
  )
}
