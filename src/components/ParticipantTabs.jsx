import { Link, useLocation } from 'react-router-dom'

const tabs = [
  { to: '/seances', label: 'Questionnaire', id: 'questionnaire' },
  { to: '/mes-reponses', label: 'Mes réponses', id: 'answers' },
  { to: '/resultats', label: 'Résultats', id: 'results' },
]

export default function ParticipantTabs() {
  const { pathname } = useLocation()
  const activeId = pathname.startsWith('/seance/') || pathname === '/seances'
    ? 'questionnaire'
    : pathname === '/mes-reponses'
      ? 'answers'
      : pathname === '/resultats'
        ? 'results'
        : null

  return (
    <nav aria-label="Espace participant" className="no-print mb-4">
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-white p-1">
        {tabs.map((tab) => {
          const active = tab.id === activeId
          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg px-2 py-3 text-center text-sm font-semibold transition sm:text-base ${
                active ? 'bg-primary text-white' : 'text-ink hover:bg-pale'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}