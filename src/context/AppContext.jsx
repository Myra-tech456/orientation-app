import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../lib/api'
import { syncClock } from '../lib/clock'

const AppContext = createContext(null)

export function useApp() {
  return useContext(AppContext)
}

export function AppProvider({ children }) {
  const [code, setCode] = useState(() => api.getStoredCode())
  const [user, setUser] = useState(null)
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(() => !!api.getStoredCode())

  const loadAnswers = useCallback(async (c) => {
    const res = await api.fetchAnswers(c)
    syncClock(res.server_now)
    const map = {}
    for (const a of res.answers) map[a.question_id] = a
    setAnswers(map)
  }, [])

  const logout = useCallback(() => {
    api.clearCode()
    setCode(null)
    setUser(null)
    setAnswers({})
  }, [])

  const login = useCallback(
    async (rawCode) => {
      const res = await api.login(rawCode)
      syncClock(res.server_now)
      api.storeCode(rawCode)
      setCode(rawCode)
      setUser({ prenom: res.prenom, consent: res.consent })
      await loadAnswers(rawCode)
    },
    [loadAnswers],
  )

  useEffect(() => {
    const stored = api.getStoredCode()
    if (!stored) return undefined
    let cancelled = false
    ;(async () => {
      try {
        await login(stored)
      } catch {
        if (!cancelled) logout()
      }
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [login, logout])

  const giveConsent = useCallback(async () => {
    await api.giveConsent(code)
    setUser((u) => ({ ...u, consent: true }))
  }, [code])

  const saveAnswer = useCallback(
    async (questionId, draft) => {
      const res = await api.saveAnswer(code, questionId, draft)
      syncClock(res.server_now)
      setAnswers((prev) => ({ ...prev, [questionId]: res.answer }))
      return res.answer
    },
    [code],
  )

  const deleteData = useCallback(async () => {
    await api.deleteMyData(code)
    logout()
  }, [code, logout])

  const value = useMemo(
    () => ({ code, user, answers, loading, login, logout, giveConsent, saveAnswer, deleteData }),
    [code, user, answers, loading, login, logout, giveConsent, saveAnswer, deleteData],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
