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

export function timeAgo(date?: string) {
  if (!date) return ''
  const then = new Date(date)
  const seconds = Math.max(0, Math.round((Date.now() - then.getTime()) / 1000))
  if (seconds < 45) return 'now'
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`
  if (seconds < 604800) return `${Math.round(seconds / 86400)}d`
  const sameYear = then.getFullYear() === new Date().getFullYear()
  return then.toLocaleDateString('en', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })
}

export function fullDate(date?: string) {
  if (!date) return ''
  return new Date(date).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}

export function clockTime(date?: string) {
  if (!date) return ''
  return new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function idOf(value: string | { _id: string } | undefined | null) {
  if (!value) return ''
  return typeof value === 'string' ? value : value._id
}
