// Horloge synchronisée sur le serveur : changer l'heure du téléphone
// ne permet pas de prolonger la fenêtre de 24 h.
let offsetMs = 0

export function syncClock(serverNowIso) {
  if (!serverNowIso) return
  offsetMs = new Date(serverNowIso).getTime() - Date.now()
}

export function nowMs() {
  return Date.now() + offsetMs
}
