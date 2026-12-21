import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { Card, Page } from '../components/Layout'
import { supabase } from '../lib/supabaseClient'
import { normalizeResults } from '../lib/results'

function safeWebUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value, window.location.origin)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

function ResultCards({ title, entries }) {
  return (
    <section aria-labelledby={title.replaceAll(' ', '-') }>
      <h2 className="mb-3 text-xl font-bold text-ink" id={title.replaceAll(' ', '-')}>{title}</h2>
      {entries.length === 0 ? (
        <Card><p className="text-ink">Aucune piste dans cette catégorie pour le moment.</p></Card>
      ) : (
        <div className="space-y-3">
          {entries.map((entry, index) => {
            const href = safeWebUrl(entry.link)
            return (
              <article key={`${entry.title || title}-${index}`} className="print-card rounded-2xl border border-border bg-white p-4 shadow-sm">
                <h3 className="text-lg font-bold text-primary-dark">{entry.title || 'Piste d’orientation'}</h3>
                <p className="mt-3 font-semibold text-ink">Pourquoi cette piste ?</p>
                <p className="mt-1 whitespace-pre-wrap text-ink">{entry.why || 'Aucune explication indiquée.'}</p>
                {href && (
                  <a href={href} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-2">
                    En savoir plus <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
                  </a>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function ResultsPage() {
  const { code } = useApp()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: rpcError } = await supabase.rpc('app_get_results', { p_code: code })
      if (rpcError) throw rpcError
      setResult(normalizeResults(data))
    } catch (err) {
      setError(err.message || 'Impossible de charger tes résultats. Réessaie dans un instant.')
    } finally {
      setLoading(false)
    }
  }, [code])

  useEffect(() => { load() }, [load])

  return (
    <Page title="Résultats" subtitle="Des idées pour explorer la suite" backTo="/seances" participantNav>
      {loading && <Card><p role="status" aria-live="polite">Chargement de tes résultats…</p></Card>}
      {!loading && error && (
        <Card>
          <p role="alert" className="text-ink">{error}</p>
          <button type="button" onClick={load} className="mt-3 min-h-11 rounded-xl bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark">Réessayer</button>
        </Card>
      )}
      {!loading && !error && result?.status === 'in_progress' && (
        <Card>
          <h2 className="text-xl font-bold text-ink">Ton questionnaire n’est pas terminé</h2>
          <p className="mt-2 text-ink">{result.answered_count} / 120 réponses enregistrées.</p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-pale" role="progressbar" aria-label="Progression du questionnaire" aria-valuemin="0" aria-valuemax="120" aria-valuenow={Math.min(result.answered_count, 120)}>
            <div className="h-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, (result.answered_count / 120) * 100))}%` }} />
          </div>
        </Card>
      )}
      {!loading && !error && result?.status === 'pending' && (
        <Card>
          <span className="inline-flex rounded-full border border-border bg-pale px-3 py-1 text-sm font-bold text-primary-dark">En attente</span>
          <p className="mt-4 whitespace-pre-line text-ink">Ton questionnaire est terminé !Danke schön für deine antworten !{'\n'}Tes réponses sont en cours d’analyse. Tes pistes d’orientation seront disponibles ici prochainement.</p>
        </Card>
      )}
      {!loading && !error && result?.status === 'published' && (
        <div className="space-y-5">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex rounded-full border border-border bg-pale px-3 py-1 text-sm font-bold text-primary-dark">Résultats publiés</span>
            <button type="button" onClick={() => window.print()} className="min-h-11 rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark">Imprimer / enregistrer en PDF</button>
          </div>
          <ResultCards title="Métiers à envisager" entries={result.jobs} />
          <ResultCards title="Formations à rechercher" entries={result.formations} />
          {result.comment && (
            <Card className="print-card">
              <h2 className="text-lg font-bold text-ink">Un mot pour toi</h2>
              <p className="mt-2 whitespace-pre-wrap text-ink">{result.comment}</p>
            </Card>
          )}
          {result.published_at && (
            <p className="text-sm text-ink">Publié le {new Date(result.published_at).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</p>
          )}
          <p className="border-t border-border pt-4 text-sm text-ink">Ces résultats sont des pistes de réflexion, pas un verdict.</p>
        </div>
      )}
      {!loading && !error && !['in_progress', 'pending', 'published'].includes(result?.status) && (
        <Card><p className="text-ink">Le statut de tes résultats n’est pas disponible pour le moment. Réessaie plus tard.</p></Card>
      )}
    </Page>
  )
}
