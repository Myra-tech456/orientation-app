// 12 séances, découpées selon les sections du questionnaire.
export const SESSIONS = [
  { id: 1, from: 1, to: 10, title: 'j\'ai pas d\'idée de titre' },
  { id: 2, from: 11, to: 22, title: "École et methodes de travail" },
  { id: 3, from: 23, to: 34, title: "centres d'intérêt" },
  { id: 4, from: 35, to: 44, title: ' activités favorites (1/2)' },
  { id: 5, from: 45, to: 54, title: ' activités favorites (2/2)' },
  { id: 6, from: 55, to: 64, title: "sociabilité et travail d'équipe" },
  { id: 7, from: 65, to: 76, title: 'Ta manière idéale de travailler' },
  { id: 8, from: 77, to: 86, title: 'Stress, responsabilités et contraintes' },
  { id: 9, from: 87, to: 96, title: 'Conditions de vie et travail' },
  { id: 10, from: 97, to: 106, title: 'études après le bac' },
  { id: 11, from: 107, to: 112, title: 'Tes expériences concrètes' },
  { id: 12, from: 113, to: 120, title: 'Projection et bilan' },
]

export const sessionOfQuestion = (questionId) =>
  SESSIONS.find((s) => questionId >= s.from && questionId <= s.to)

export const sessionSize = (s) => s.to - s.from + 1
