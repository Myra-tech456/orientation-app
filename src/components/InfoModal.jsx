export default function InfoModal({ info, onClose }) {
  if (!info) return null
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{info.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl leading-none text-slate-500"
            aria-label="Fermer"
          >
            ×
          </button>
        </div>
        <p className="mt-2 text-slate-700">{info.summary}</p>

        <h3 className="mt-4 font-semibold">À savoir</h3>
        <ul className="list-disc pl-5 text-slate-700">
          {info.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>

        <h3 className="mt-4 font-semibold text-green-700">Avantages</h3>
        <ul className="list-disc pl-5 text-slate-700">
          {info.pros.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>

        <h3 className="mt-4 font-semibold text-red-700">Inconvénients</h3>
        <ul className="list-disc pl-5 text-slate-700">
          {info.cons.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-indigo-600 text-white py-3 font-semibold"
        >
          Fermer
        </button>
      </div>
    </div>
  )
}
