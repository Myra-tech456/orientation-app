import { Link } from 'react-router-dom'
import ParticipantTabs from './ParticipantTabs'

export function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center text-slate-500">
      Chargement…
    </div>
  )
}

export function Page({ title, subtitle, backTo, children, wide = false, participantNav = false }) {
  const width = wide || participantNav ? 'max-w-6xl' : 'max-w-2xl'

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-indigo-700 text-white">
        <div className={`mx-auto px-4 py-4 ${width}`}>
          {backTo && (
            <Link to={backTo} className="text-sm text-indigo-100 underline">
              ← Retour
            </Link>
          )}
          <h1 className="text-xl font-bold leading-tight">{title}</h1>
          {subtitle && <p className="text-sm text-indigo-100 mt-1">{subtitle}</p>}
        </div>
      </header>
      <main className={`mx-auto px-4 py-5 ${width}`}>
        {participantNav ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
            <ParticipantTabs />
            <div className="min-w-0">{children}</div>
          </div>
        ) : children}
      </main>
    </div>
  )
}

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-slate-200 p-4 ${className}`}>
      {children}
    </div>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500',
    secondary: 'bg-white text-indigo-700 border border-indigo-300 hover:bg-indigo-50 disabled:opacity-50',
    danger: 'bg-white text-red-600 border border-red-300 hover:bg-red-50 disabled:opacity-50',
  }
  return (
    <button
      type="button"
      className={`rounded-xl px-4 py-3 font-semibold transition ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
