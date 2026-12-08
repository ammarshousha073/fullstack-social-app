import clsx from 'clsx'
import { Loader2, X } from 'lucide-react'
import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { assetUrl } from '../lib/api'
import { fullName, initials } from '../lib/format'
import type { User } from '../lib/types'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; size?: 'sm' | 'md' }
>(function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background,color,transform,box-shadow] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-8 px-3.5 text-[13px]' : 'h-10 px-5 text-sm',
        variant === 'primary' && 'bg-ink text-paper hover:bg-ink/85',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-ink/30',
        variant === 'ghost' && 'text-muted hover:bg-sunken hover:text-ink',
        variant === 'danger' && 'bg-accent text-accent-ink hover:brightness-95',
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
})

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }>(
  function Input({ label, hint, error, className, id, ...props }, ref) {
    const inputId = id ?? props.name
    return (
      <label htmlFor={inputId} className="block">
        {label && <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>}
        <input
          ref={ref}
          id={inputId}
          className={clsx(
            'h-11 w-full rounded-xl border bg-surface px-3.5 text-[15px] outline-none transition placeholder:text-faint focus:border-ink focus:ring-4 focus:ring-ink/5',
            error ? 'border-accent' : 'border-line',
            className,
          )}
          {...props}
        />
        {(error || hint) && (
          <span className={clsx('mt-1.5 block text-xs', error ? 'text-accent' : 'text-muted')}>{error ?? hint}</span>
        )}
      </label>
    )
  },
)

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={clsx(
        'w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-faint',
        className,
      )}
      {...props}
    />
  )
})

const tones = ['#E4572E', '#2F7D5B', '#3B5BA9', '#B7791F', '#7A4E9E', '#1F7A8C']

function toneFor(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return tones[Math.abs(hash) % tones.length]
}

export function Avatar({ user, size = 40, link = false, ring = false }: { user?: Partial<User> | null; size?: number; link?: boolean; ring?: boolean }) {
  const src = assetUrl(user?.image)
  const body = (
    <span
      className={clsx(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-semibold text-white select-none',
        ring && 'ring-4 ring-surface',
      )}
      style={{ width: size, height: size, fontSize: size * 0.38, background: src ? 'var(--sunken)' : toneFor(user?._id ?? user?.email ?? 'x') }}
      title={fullName(user)}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" loading="lazy" /> : initials(user)}
    </span>
  )
  if (link && user?._id) {
    return (
      <Link to={`/u/${user._id}`} className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-accent">
        {body}
      </Link>
    )
  }
  return body
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={clsx('rounded-2xl border border-line bg-surface shadow-card', className)}>{children}</section>
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('size-5 animate-spin text-muted', className)} />
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-sunken text-muted">{icon}</div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
        className={clsx('rise max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface sm:rounded-3xl', wide ? 'sm:max-w-xl' : 'sm:max-w-md')}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-5 py-4">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-baseline font-display text-[26px] font-bold tracking-[-0.04em]', className)}>
      orbit
      <span className="ml-0.5 inline-block size-[7px] rounded-full bg-accent" />
    </span>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-sunken p-1">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={clsx(
            'inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition',
            value === option.value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
          {option.count ? <span className="rounded-full bg-accent px-1.5 text-[11px] leading-[18px] text-accent-ink">{option.count}</span> : null}
        </button>
      ))}
    </div>
  )
}
