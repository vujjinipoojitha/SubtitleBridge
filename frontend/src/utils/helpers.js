export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ne', name: 'Nepali' },
  { code: 'bo', name: 'Tibetan' },
  { code: 'zh', name: 'Chinese' },
  { code: 'hi', name: 'Hindi' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'ar', name: 'Arabic' },
  { code: 'ja', name: 'Japanese' },
]

export function getLanguageName(code) {
  return LANGUAGES.find(l => l.code === code)?.name || code
}

export function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now - d
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffDays === 0) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } else if (diffDays === 1) {
    return 'Yesterday'
  } else if (diffDays < 7) {
    return d.toLocaleDateString([], { weekday: 'short' })
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function getRoomName(room, myId, users) {
  if (room.display_name) return room.display_name
  if (!room.is_group && room.members?.length === 2) {
    const otherId = room.members.find(id => id !== myId)
    return users[otherId]?.display_name || 'Unknown'
  }
  return room.name || 'Group Chat'
}

export function getRoomAvatar(room, myId, users) {
  if (!room.is_group && room.members?.length === 2) {
    const otherId = room.members.find(id => id !== myId)
    return users[otherId] || null
  }
  return null
}

export function getTranslation(message, myLanguage) {
  if (!message.translations) return null
  return message.translations[myLanguage] || null
}

export function isTibetan(lang) {
  return lang === 'bo'
}