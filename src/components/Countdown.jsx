import { useEffect, useRef, useState } from 'react'
import { nowMs } from '../lib/clock'

export function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(h)} h ${pad(m)} min ${pad(s)} s`
}

export default function Countdown({ lockedAt, onExpire }) {
  const target = new Date(lockedAt).getTime()
  const [remaining, setRemaining] = useState(() => target - nowMs())
  const expireRef = useRef(onExpire)

  useEffect(() => {
    expireRef.current = onExpire
  }, [onExpire])

  useEffect(() => {
    const id = setInterval(() => {
      const r = target - nowMs()
      setRemaining(r)
      if (r <= 0) {
        clearInterval(id)
        if (expireRef.current) expireRef.current()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [target])

  if (remaining <= 0) {
    return <span className="text-slate-500">🔒 Réponse verrouillée</span>
  }
  return (
    <span className="text-amber-700">
      ⏳ temps restant pour modifier : <strong className="tabular-nums">{formatRemaining(remaining)}</strong>
    </span>
  )
}
