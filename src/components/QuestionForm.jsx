import { useState } from 'react'
import Countdown from './Countdown'
import InfoModal from './InfoModal'
import { formationInfo } from '../data/formationInfo'
import { DONT_KNOW_LABEL } from '../lib/format'
import { nowMs } from '../lib/clock'

const MIN_JUSTIFICATION = 10

function draftFromSaved(a) {
  if (!a) return { choices: [], scale: null, dontKnow: false, justification: '' }
  return {
    choices: a.choices || [],
    scale: a.scale ?? null,
    dontKnow: !!a.dont_know,
    justification: a.justification || '',
  }
}

function sameDraft(a, b, ordered = false) {
  const choicesA = ordered ? a.choices : [...a.choices].sort()
  const choicesB = ordered ? b.choices : [...b.choices].sort()
  return (
    choicesA.join(',') === choicesB.join(',') &&
    a.scale === b.scale &&
    a.dontKnow === b.dontKnow &&
    a.justification.trim() === b.justification.trim()
  )
}

function isCompleteRanking(question, choices) {
  if (!question?.options?.length || !Array.isArray(choices) || choices.length !== question.options.length) {
    return false
  }
  const uniqueChoices = new Set(choices)
  return uniqueChoices.size === question.options.length && question.options.every((option) => uniqueChoices.has(option.key))
}

const ERRORS = {
  LOCKED: 'Cette réponse est maintenant verrouillée (les 24 h sont passées).',
  JUSTIFICATION_REQUIRED: 'La justification doit faire au moins 10 caractères.',
  ANSWER_REQUIRED: 'Choisis une réponse avant de continuer.',
  INVALID_CODE: 'Ta session a expiré. Reconnecte-toi avec ton code.',
}

export default function QuestionForm({
  question: q,
  saved,
  position,
  total,
  isFirst,
  isLast,
  onSave,
  onPrev,
  onNext,
}) {
  const [draft, setDraft] = useState(() => draftFromSaved(saved))
  const [locked, setLocked] = useState(
    () => !!saved && nowMs() >= new Date(saved.locked_at).getTime(),
  )
  const [infoKey, setInfoKey] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const justificationOk = draft.justification.trim().length >= MIN_JUSTIFICATION
  const answerOk =
    draft.dontKnow ||
    (q.type === 'scale'
      ? draft.scale !== null
      : q.type === 'ranking'
        ? isCompleteRanking(q, draft.choices)
        : draft.choices.length > 0)
  const valid = justificationOk && answerOk
  const changed = !saved || !sameDraft(draft, draftFromSaved(saved), q.type === 'ranking')

  function toggleChoice(key) {
    if (locked) return
    setDraft((d) => {
      if (q.type === 'single') return { ...d, choices: [key], dontKnow: false }
      if (d.choices.includes(key)) return { ...d, choices: d.choices.filter((k) => k !== key) }
      if (d.choices.length >= q.max) return d
      return { ...d, choices: [...d.choices, key], dontKnow: false }
    })
  }

  function pickScale(n) {
    if (locked) return
    setDraft((d) => ({ ...d, scale: n, dontKnow: false }))
  }

  function moveRankedChoice(key, direction) {
    if (locked || draft.dontKnow) return
    setDraft((d) => {
      const order = isCompleteRanking(q, d.choices)
        ? [...d.choices]
        : q.options.map((option) => option.key)
      const index = order.indexOf(key)
      const nextIndex = index + direction
      if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return d
      ;[order[index], order[nextIndex]] = [order[nextIndex], order[index]]
      return { ...d, choices: order, dontKnow: false }
    })
  }

  function dropRankedChoice(targetKey, event) {
    event.preventDefault()
    if (locked || draft.dontKnow) return
    const movingKey = event.dataTransfer.getData('text/plain')
    if (!movingKey || movingKey === targetKey) return
    setDraft((d) => {
      const order = isCompleteRanking(q, d.choices)
        ? [...d.choices]
        : q.options.map((option) => option.key)
      const sourceIndex = order.indexOf(movingKey)
      const targetIndex = order.indexOf(targetKey)
      if (sourceIndex < 0 || targetIndex < 0) return d
      ;[order[sourceIndex], order[targetIndex]] = [order[targetIndex], order[sourceIndex]]
      return { ...d, choices: order, dontKnow: false }
    })
  }

  function toggleDontKnow() {
    if (locked) return
    setDraft((d) =>
      d.dontKnow
        ? { ...d, dontKnow: false }
        : { ...d, dontKnow: true, choices: [], scale: null },
    )
  }

  async function persist() {
    if (locked || !changed) return true
    setSaving(true)
    setError('')
    try {
      await onSave(q.id, draft)
      return true
    } catch (e) {
      if (e.code === 'LOCKED') setLocked(true)
      setError(ERRORS[e.code] || "Impossible d'enregistrer. Vérifie ta connexion et réessaie.")
      return false
    } finally {
      setSaving(false)
    }
  }

  async function goNext() {
    if (!locked && !valid) return
    if (await persist()) onNext()
  }

  async function goPrev() {
    if (!locked && valid && changed) {
      if (!(await persist())) return
    }
    onPrev()
  }

  const selectedCount = draft.choices.length
  const info = infoKey ? formationInfo[infoKey] : null
  const rankingOrder =
    q.type === 'ranking'
      ? isCompleteRanking(q, draft.choices)
        ? draft.choices
        : q.options.map((option) => option.key)
      : []

  return (
    <div className="pb-32">
      <div className="mb-4">
        <div className="flex justify-between text-sm text-slate-500 mb-1">
          <span>
            Question {position} / {total}
          </span>
          <span>N° {q.id} sur 120</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${(position / total) * 100}%` }}
          />
        </div>
      </div>

      <h2 className="text-xl font-bold leading-snug">{q.text}</h2>

      {q.note && (
        <p className="mt-3 text-sm bg-sky-50 border border-sky-200 text-sky-900 rounded-xl p-3">
          {q.note}
        </p>
      )}

      {q.type === 'multi' && (
        <p className="mt-2 text-sm text-slate-600">
          Choisis jusqu’à {q.max} réponses ({selectedCount}/{q.max}).
          {q.hasInfo && ' Appuie sur ⓘ pour lire une présentation de chaque formation.'}
        </p>
      )}

      {q.type === 'scale' && <p className="mt-2 text-sm text-slate-600">{q.scaleHelp}</p>}

      <div className="mt-4 space-y-2">
        {q.type === 'scale' ? (
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${q.scaleMax}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: q.scaleMax }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                disabled={locked}
                onClick={() => pickScale(n)}
                aria-pressed={draft.scale === n}
                className={`rounded-xl border-2 py-4 text-lg font-bold transition ${
                  draft.scale === n
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          q.type === 'ranking' ? (
            <div>
              {saved && !saved.dont_know && !isCompleteRanking(q, saved.choices || []) && (
                <p role="status" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  {locked
                    ? 'Ta réponse a été enregistrée avant ce classement et ne peut plus être modifiée depuis cette page.'
                    : 'Ta réponse précédente ne contenait pas le classement. Classe les critères pour la remplacer.'}
                </p>
              )}
              <ol className="space-y-2" aria-label="Critères classés du plus important au moins important">
                {rankingOrder.map((key, index) => {
                  const option = q.options.find((item) => item.key === key)
                  if (!option) return null
                  return (
                    <li key={key}>
                      <div
                        draggable={!locked && !draft.dontKnow}
                        onDragStart={(event) => {
                          event.dataTransfer.setData('text/plain', key)
                          event.dataTransfer.effectAllowed = 'move'
                        }}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => dropRankedChoice(key, event)}
                        className={`flex min-h-16 items-center gap-3 rounded-xl border-2 bg-white px-3 py-3 ${
                          locked || draft.dontKnow
                            ? 'border-slate-200 opacity-70'
                            : 'border-slate-300 cursor-grab active:cursor-grabbing'
                        }`}
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-700"
                          aria-label={`Priorité ${index + 1}`}
                        >
                          {index + 1}
                        </span>
                        <span className="flex-1 font-medium">{option.label}</span>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            disabled={locked || draft.dontKnow || index === 0}
                            onClick={() => moveRankedChoice(key, -1)}
                            aria-label={`Monter ${option.label}`}
                            className="min-h-10 min-w-10 rounded-lg border border-slate-300 text-lg font-bold disabled:opacity-40"
                          >
                            <span aria-hidden="true">↑</span>
                          </button>
                          <button
                            type="button"
                            disabled={locked || draft.dontKnow || index === rankingOrder.length - 1}
                            onClick={() => moveRankedChoice(key, 1)}
                            aria-label={`Descendre ${option.label}`}
                            className="min-h-10 min-w-10 rounded-lg border border-slate-300 text-lg font-bold disabled:opacity-40"
                          >
                            <span aria-hidden="true">↓</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          ) : (
          q.options.map((o) => {
            const selected = draft.choices.includes(o.key)
            const full = q.type === 'multi' && !selected && selectedCount >= q.max
            return (
              <div key={o.key} className="flex items-stretch gap-2">
                <button
                  type="button"
                  disabled={locked || full}
                  onClick={() => toggleChoice(o.key)}
                  aria-pressed={selected}
                  className={`flex-1 text-left rounded-xl border-2 px-4 py-3 transition ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-slate-300 bg-white'
                  } ${full ? 'opacity-40' : ''}`}
                >
                  <span className="font-bold mr-2">{o.key}.</span>
                  {o.label}
                </button>
                {q.hasInfo && formationInfo[o.key] && (
                  <button
                    type="button"
                    onClick={() => setInfoKey(o.key)}
                    aria-label={`Informations : ${o.label}`}
                    className="w-12 rounded-xl border-2 border-slate-300 bg-white text-indigo-700 text-xl font-bold"
                  >
                    ⓘ
                  </button>
                )}
              </div>
            )
          })
          )
        )}

        <button
          type="button"
          disabled={locked}
          onClick={toggleDontKnow}
          aria-pressed={draft.dontKnow}
          className={`w-full text-left rounded-xl border-2 border-dashed px-4 py-3 transition ${
            draft.dontKnow ? 'border-amber-500 bg-amber-50' : 'border-slate-300 bg-white'
          }`}
        >
          🤷 {DONT_KNOW_LABEL}
        </button>
      </div>

      <div className="mt-5">
        <label htmlFor="justification" className="block font-semibold">
          Justification <span className="text-red-600">*</span>
        </label>
        <p className="text-sm text-slate-600 mb-2">
          {draft.dontKnow
            ? "Qu'est-ce qui te bloque ? Qu'est-ce qui te manquerait pour savoir ?"
            : 'Pourquoi ce choix ? Un exemple concret, une situation vécue…'}
        </p>
        <textarea
          id="justification"
          rows={4}
          disabled={locked}
          value={draft.justification}
          onChange={(e) => setDraft((d) => ({ ...d, justification: e.target.value }))}
          className="w-full rounded-xl border-2 border-slate-300 p-3 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          placeholder="Écris ici…"
        />
        <p className={`text-xs mt-1 ${justificationOk ? 'text-green-700' : 'text-slate-500'}`}>
          {draft.justification.trim().length} / {MIN_JUSTIFICATION} caractères minimum
        </p>
      </div>

      {saved && (
        <p className="mt-3 text-sm">
          <Countdown lockedAt={saved.locked_at} onExpire={() => setLocked(true)} />
        </p>
      )}

      {error && (
        <p className="mt-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl p-3">
          {error}
        </p>
      )}

      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-3">
        <div className="mx-auto max-w-2xl flex gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={saving}
            className="rounded-xl border-2 border-slate-300 px-4 py-3 font-semibold text-slate-700 disabled:opacity-50"
          >
            {isFirst ? '← Séances' : '← Précédent'}
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={saving || (!locked && !valid)}
            className="flex-1 rounded-xl bg-indigo-600 text-white px-4 py-3 font-semibold disabled:bg-slate-300 disabled:text-slate-500"
          >
            {saving ? 'Enregistrement…' : isLast ? 'Terminer la séance ✓' : 'Suivant →'}
          </button>
        </div>
        {!locked && !valid && (
          <p className="mx-auto max-w-2xl text-xs text-slate-500 mt-2">
            Choisis une réponse et écris une justification d’au moins {MIN_JUSTIFICATION} caractères.
          </p>
        )}
      </div>

      <InfoModal info={info} onClose={() => setInfoKey(null)} />
    </div>
  )
}
