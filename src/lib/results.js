export function unwrapResults(data) {
  if (data && typeof data === 'object' && data.ok === false) {
    throw new Error(data.error || 'La fonction de résultats a retourné une erreur.')
  }

  let value = data
  if (value && typeof value === 'object' && value.result && typeof value.result === 'object') {
    value = value.result
  } else if (value && typeof value === 'object' && value.data && typeof value.data === 'object' && !Array.isArray(value.data)) {
    value = value.data
  }
  return value && typeof value === 'object' ? value : {}
}

function firstDefined(obj, keys, fallback) {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) return obj[key]
  }
  return fallback
}

export function normalizeResults(data) {
  const raw = unwrapResults(data)
  const jobs = Array.isArray(raw.jobs) ? raw.jobs : []
  const formations = Array.isArray(raw.formations) ? raw.formations : []
  const comment = firstDefined(raw, ['comment', 'personal_comment', 'commentaire', 'p_comment'], '') || ''
  const privateNote = firstDefined(raw, ['private_note', 'privateNote', 'note_privee', 'p_private_note'], '') || ''
  const status = String(raw.status || '').toLowerCase()
  const published = raw.published === true || raw.is_published === true || raw.isPublished === true || status === 'published'
  const explicitExists = firstDefined(raw, ['exists', 'has_results', 'has_result', 'result_exists', 'saved', 'has_draft'], undefined)
  const hasContent = jobs.length > 0 || formations.length > 0 || String(comment).trim() !== '' || String(privateNote).trim() !== ''
  const exists = typeof explicitExists === 'boolean' ? explicitExists : (hasContent || published || status === 'draft' || Boolean(raw.updated_at))

  return {
    ...raw,
    status,
    answered_count: Number(raw.answered_count ?? raw.answeredCount ?? 0),
    jobs,
    formations,
    comment: String(comment),
    private_note: String(privateNote),
    published,
    published_at: firstDefined(raw, ['published_at', 'publishedAt', 'date_publication'], null),
    exists,
  }
}

export function resultStatusForParticipant(participant, data) {
  if (Number(participant?.answered_count || 0) < 120) return 'Incomplet'
  const result = data ? normalizeResults(data) : null
  if (result?.published) return 'Publié'
  if (result?.exists) return 'Brouillon'
  return 'À préparer'
}
