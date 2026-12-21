import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Button, Card, Spinner } from '../components/Layout'

export default function LoginPage() {
  const { user, loading, login, giveConsent, logout } = useApp()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [accepted, setAccepted] = useState(false)

  if (loading) return <Spinner />
  if (user?.consent) return <Navigate to="/seances" replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(code.trim())
    } catch (err) {
      setError(
        err.code === 'INVALID_CODE'
          ? "Code invalide, ou trop d'essais. Vérifie ton code et réessaie dans quelques minutes."
          : 'Connexion impossible. Vérifie ta connexion internet.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function accept() {
    setBusy(true)
    try {
      await giveConsent()
    } catch {
      setError("Impossible d'enregistrer ton accord. Réessaie.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--login-background)' }}>
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-extrabold text-white text-center">Questionnaire d’orientation</h1>
        <p className="text-indigo-100 text-center mt-2 mb-6">
          120 questions pour mieux comprendre tes goûts et explorer des pistes d’études.
        </p>

        {!user ? (
          <Card>
            <form onSubmit={submit}>
              <label htmlFor="code" className="font-semibold">
                Ton code d’accès
              </label>
              <input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="XXXX-XXXX-XXXX"
                className="mt-2 w-full rounded-xl border-2 border-slate-300 p-3 text-lg tracking-widest uppercase focus:border-indigo-600 focus:outline-none"
              />
              {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
              <Button
                type="submit"
                disabled={busy || code.trim().length < 6}
                className="w-full mt-4"
              >
                {busy ? 'Connexion…' : 'Entrer'}
              </Button>
            </form>
          </Card>
        ) : (
          <Card>
            <h2 className="text-xl font-bold">Bonjour {user.prenom} 💫🤍</h2>
            <p className="mt-3 text-slate-700">
              Ce questionnaire est un outil de réflexion : il ne choisit pas ton métier,ni ta spé à ta place (de toute façon j'ai pas mis la fonctionnalité) .
               Il y a 12 séances de 6 à 12 questions. Pour chaque question, tu choisis une réponse puis tu
              expliques ton choix.
            </p>
            <ul className="mt-3 list-disc pl-5 text-sm text-slate-700 space-y-1">
              <li>Tes réponses sont enregistrées au fur et à mesure.</li>
              <li>Tu peux modifier chaque réponse pendant 24 h après l’avoir validée.(j'avais juste envie de mettre des comptes à rebours)</li>
              <li>Tes réponses sont visibles uniquement par la personne qui t’a donné ce code.(par moi du coup;)</li>
              <li>Tu peux supprimer toutes tes données à tout moment depuis la page des séances.(your secret are safe with me)</li>
            </ul>
            <label className="mt-4 flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-1 h-5 w-5"
              />
              <span>J’ai compris et j’accepte que mes réponses soient enregistrées.</span>
            </label>
            {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            <Button onClick={accept} disabled={!accepted || busy} className="w-full mt-4">
              {busy ? 'Enregistrement…' : 'Commencer'}
            </Button>
            <button type="button" onClick={logout} className="w-full mt-3 text-sm text-slate-500 underline">
              Ce n’est pas moi
            </button>
          </Card>
        )}
      </div>
    </div>
  )
}
