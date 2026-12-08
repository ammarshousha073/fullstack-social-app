import type { User } from './types'

export function fullName(user?: Partial<User> | null) {
  if (!user) return 'Unknown'
  return user.username || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'Unknown'
}

export function initials(user?: Partial<User> | null) {
  const name = fullName(user)
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function handle(user?: Partial<User> | null) {
  return '@' + (user?.email?.split('@')[0] ?? 'member')
}

const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]

export function timeAgo(date?: string) {
  if (!date) return ''
  const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000)
  if (Math.abs(seconds) < 45) return 'just now'
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' })
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
  }
  return rtf.format(Math.round(seconds / 60), 'minute')
}

export function clockTime(date?: string) {
  if (!date) return ''
  return new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function idOf(value: string | { _id: string } | undefined | null) {
  if (!value) return ''
  return typeof value === 'string' ? value : value._id
}
