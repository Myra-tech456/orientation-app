import { Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import LoginPage from './pages/LoginPage'
import SessionsPage from './pages/SessionsPage'
import SessionPage from './pages/SessionPage'
import AnswersPage from './pages/AnswersPage'
import AdminPage from './pages/AdminPage'
import ResultsPage from './pages/ResultsPage'
import { Spinner } from './components/Layout'

function RequireAuth({ children }) {
  const { user, loading } = useApp()
  if (loading) return <Spinner />
  if (!user || !user.consent) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <AppProvider>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/seances" element={<RequireAuth><SessionsPage /></RequireAuth>} />
        <Route path="/seance/:id" element={<RequireAuth><SessionPage /></RequireAuth>} />
        <Route path="/mes-reponses" element={<RequireAuth><AnswersPage /></RequireAuth>} />
        <Route path="/resultats" element={<RequireAuth><ResultsPage /></RequireAuth>} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  )
}
