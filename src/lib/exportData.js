import { QUESTION_BY_ID, SECTIONS, answerLabel, formatDate } from './format'
import { sessionOfQuestion } from '../data/sessions'

const COLUMNS = [
  { header: 'Séance', key: 'seance', width: 9 },
  { header: 'N°', key: 'num', width: 6 },
  { header: 'Section', key: 'section', width: 30 },
  { header: 'Question', key: 'question', width: 60 },
  { header: 'Réponse', key: 'reponse', width: 55 },
  { header: 'Justification', key: 'justification', width: 70 },
  { header: 'Répondu le', key: 'repondu', width: 18 },
  { header: 'Dernière modification', key: 'modif', width: 20 },
  { header: 'Modifiable jusqu’au', key: 'verrou', width: 20 },
]

// answers : tableau d'objets { question_id, choices, scale, dont_know, justification, first_answered_at, updated_at, locked_at? }
export function buildRows(answers) {
  return [...answers]
    .sort((a, b) => a.question_id - b.question_id)
    .map((a) => {
      const q = QUESTION_BY_ID[a.question_id]
      const lockedAt =
        a.locked_at || new Date(new Date(a.first_answered_at).getTime() + 24 * 3600 * 1000).toISOString()
      return {
        seance: sessionOfQuestion(a.question_id)?.id ?? '',
        num: a.question_id,
        section: SECTIONS[q.section - 1],
        question: q.text,
        reponse: answerLabel(q, a),
        justification: a.justification,
        repondu: formatDate(a.first_answered_at),
        modif: formatDate(a.updated_at),
        verrou: formatDate(lockedAt),
      }
    })
}

function safeName(prenom) {
  return (prenom || 'participant').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/-+/g, '-')
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function downloadExcel(rows, prenom) {
  const mod = await import('exceljs')
  const ExcelJS = mod.default ?? mod
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(`Réponses ${prenom || ''}`.trim().slice(0, 31))
  ws.columns = COLUMNS
  ws.addRows(rows)
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } }
  ws.eachRow((row) => {
    row.alignment = { vertical: 'top', wrapText: true }
  })
  const buffer = await wb.xlsx.writeBuffer()
  saveBlob(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `reponses-orientation-${safeName(prenom)}.xlsx`,
  )
}

export function downloadCsv(rows, prenom) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [COLUMNS.map((c) => esc(c.header)).join(';')]
  for (const r of rows) lines.push(COLUMNS.map((c) => esc(r[c.key])).join(';'))
  // BOM pour que Excel lise correctement les accents
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  saveBlob(blob, `reponses-orientation-${safeName(prenom)}.csv`)
}
