import clsx from 'clsx'
import { Loader2, X } from 'lucide-react'
import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { assetUrl } from '../lib/api'
import { fullName, initials } from '../lib/format'
import type { User } from '../lib/types'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; size?: 'sm' | 'md' | 'lg' }
>(function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition-[background,color,border-color,transform,box-shadow,opacity] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        size === 'sm' && 'h-8 px-3.5 text-[13px]',
        size === 'md' && 'h-10 px-[18px] text-sm',
        size === 'lg' && 'h-12 px-6 text-[15px]',
        variant === 'primary' && 'bg-ink text-paper hover:opacity-90',
        variant === 'accent' && 'bg-accent text-accent-ink shadow-[0_1px_0_rgba(255,255,255,0.15)_inset] hover:brightness-[1.06]',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-line-strong hover:bg-hover',
        variant === 'ghost' && 'text-muted hover:bg-hover hover:text-ink',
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

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md'; active?: boolean }>(
  function IconButton({ label, size = 'md', active, className, children, ...props }, ref) {
    return (
      <button
        ref={ref}
        aria-label={label}
        title={label}
        className={clsx(
          'grid shrink-0 place-items-center rounded-full transition duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40',
          size === 'sm' ? 'size-8' : 'size-9',
          active ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink',
          className,
        )}
        {...props}
      >
        {children}
      </button>
    )
  },
)

export function Menu({ trigger, children, align = 'right', className }: { trigger: (props: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false)
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open && (
        <div
          role="menu"
          className={clsx(
            'menu-in absolute z-40 mt-1.5 min-w-[200px] rounded-2xl border border-line bg-surface p-1.5 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0',
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon, children, onClick, tone, hint }: { icon?: ReactNode; children: ReactNode; onClick: () => void; tone?: 'danger'; hint?: string }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={clsx(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-hover',
        tone === 'danger' ? 'text-accent' : 'text-ink',
      )}
    >
      {icon && <span className={clsx('grid size-5 place-items-center', tone === 'danger' ? 'text-accent' : 'text-muted')}>{icon}</span>}
      <span className="flex-1">{children}</span>
      {hint && <span className="text-xs text-faint">{hint}</span>}
    </button>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton rounded-md', className)} />
}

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
            'h-12 w-full rounded-xl border bg-surface px-4 text-[15px] outline-none transition duration-150 placeholder:text-faint hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-accent/15',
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
  return <section className={clsx('rounded-[20px] border border-line bg-surface shadow-card', className)}>{children}</section>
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

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <circle cx="16" cy="16" r="7" fill="currentColor" />
      <ellipse cx="16" cy="16" rx="14" ry="6.2" transform="rotate(-28 16 16)" stroke="currentColor" strokeWidth="1.8" opacity="0.35" />
      <circle cx="27.4" cy="9.8" r="3" fill="var(--accent)" />
    </svg>
  )
}

export function Logo({ className, mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 font-display text-[24px] font-bold tracking-[-0.045em] text-ink', className)}>
      {mark && <LogoMark size={30} />}
      <span>
        orbit<span className="text-accent">.</span>
      </span>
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

export function PageHeader({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-14 z-20 -mx-3 bg-paper/85 px-4 pb-3 pt-4 backdrop-blur-xl sm:mx-0 sm:px-1 md:top-0 md:pt-7">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[24px] leading-tight tracking-[-0.03em] md:text-[28px]">{title}</h1>
          {subtitle && <p className="mt-0.5 truncate text-sm text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </header>
  )
}
