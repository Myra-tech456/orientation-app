import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const tabs = [
  { to: '/seances', label: 'Questionnaire', id: 'questionnaire' },
  { to: '/mes-reponses', label: 'Réponses', id: 'answers' },
  { to: '/resultats', label: 'Résultats', id: 'results' },
]

function activeTabForPath(pathname) {
  if (pathname.startsWith('/seance/') || pathname === '/seances') return 'questionnaire'
  if (pathname === '/mes-reponses') return 'answers'
  if (pathname === '/resultats') return 'results'
  return null
}

function NavLinks({ activeId, onNavigate }) {
  return tabs.map((tab) => {
    const active = tab.id === activeId
    return (
      <Link
        key={tab.id}
        to={tab.to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={`block min-h-12 rounded-xl px-4 py-3 font-semibold transition ${
          active ? 'bg-primary text-white' : 'text-ink hover:bg-pale'
        }`}
      >
        {tab.label}
      </Link>
    )
  })
}

export default function ParticipantTabs() {
  const { pathname } = useLocation()
  const activeId = activeTabForPath(pathname)
  const activeTab = tabs.find((tab) => tab.id === activeId)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <div className="no-print mb-4 lg:hidden">
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="participant-mobile-navigation"
          onClick={() => setMenuOpen(true)}
          className="flex min-h-12 w-full items-center justify-between rounded-xl border border-border bg-white px-4 py-3 font-semibold text-ink shadow-sm"
        >
          <span className="flex items-center gap-3"><span aria-hidden="true" className="text-xl">☰</span> Menu</span>
          <span className="text-primary">{activeTab?.label || 'Navigation'}</span>
        </button>
      </div>

      <aside className="no-print hidden lg:sticky lg:top-5 lg:block lg:self-start">
        <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
          <h2 className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wide text-ink">Espace participant</h2>
          <nav aria-label="Espace participant" className="space-y-1">
            <NavLinks activeId={activeId} />
          </nav>
        </div>
      </aside>

      {menuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" id="participant-mobile-navigation">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/60"
          />
          <aside role="dialog" aria-modal="true" aria-label="Navigation participant" className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col border-r border-border bg-page p-5 shadow-2xl">
            <div className="mb-5 flex items-start justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink">Espace participant</p>
                <p className="mt-1 text-lg font-bold text-primary-dark">{activeTab?.label || 'Menu'}</p>
              </div>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" className="min-h-11 min-w-11 rounded-lg text-2xl text-ink hover:bg-pale">×</button>
            </div>
            <nav aria-label="Navigation participant" className="space-y-2">
              <NavLinks activeId={activeId} onNavigate={() => setMenuOpen(false)} />
            </nav>
          </aside>
        </div>
      )}
    </>
  )
}
