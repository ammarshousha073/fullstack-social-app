import clsx from 'clsx'
import { ChevronRight, LogOut, Monitor, Moon, Snowflake, Sun } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar, Button, Card, Modal, PageHeader } from '../components/ui'
import { useAuth, useMe } from '../context/auth'
import { fullName, handle } from '../lib/format'
import { useToast } from '../context/toast'
import { api, errorMessage, tokens } from '../lib/api'
import { useTheme } from '../lib/theme'

function Row({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-[18px]">
      <div className="max-w-sm">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
      </div>
      {children}
    </div>
  )
}

function Group({ label, children, tone }: { label: string; children: React.ReactNode; tone?: 'danger' }) {
  return (
    <section className="mt-6 first:mt-2">
      <h2 className={clsx('mb-2 px-1 text-xs font-bold uppercase tracking-[0.1em]', tone === 'danger' ? 'text-accent' : 'text-faint')}>{label}</h2>
      <Card className={clsx('divide-y divide-line', tone === 'danger' && 'border-accent/30')}>{children}</Card>
    </section>
  )
}

export function Settings() {
  const { theme, toggle } = useTheme()
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [confirmFreeze, setConfirmFreeze] = useState(false)
  const [freezing, setFreezing] = useState(false)

  const me = useMe()
  const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ] as const

  return (
    <div className="px-3 pb-8 sm:px-0">
      <PageHeader title="Settings" subtitle="Manage your account, look and security." />

      <Group label="Account">
        <Link to={`/u/${me._id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-hover">
          <Avatar user={me} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{fullName(me)}</p>
            <p className="truncate text-sm text-muted">
              {handle(me)} · {me.email}
            </p>
          </div>
          <span className="hidden text-sm font-semibold text-muted sm:inline">Edit profile</span>
          <ChevronRight className="size-4 text-faint" />
        </Link>
      </Group>

      <Group label="Appearance">
        <Row title="Theme" body="Paper for daylight, Plum for late nights.">
          <div className="inline-flex rounded-full border border-line bg-sunken p-1" role="radiogroup" aria-label="Theme">
            {themes.map((option) => (
              <button
                key={option.value}
                role="radio"
                aria-checked={theme === option.value}
                onClick={() => theme !== option.value && toggle()}
                className={clsx(
                  'inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition',
                  theme === option.value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
                )}
              >
                <option.icon className="size-3.5" />
                {option.label}
              </button>
            ))}
          </div>
        </Row>
      </Group>

      <Group label="Security">
        <Row title="Log out of this device" body="End your session on this browser.">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
          >
            <LogOut className="size-3.5" /> Log out
          </Button>
        </Row>
        <Row title="Log out everywhere" body="Sign out of every device that is using your account.">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await logout(true)
              navigate('/login')
            }}
          >
            <Monitor className="size-3.5" /> Log out all
          </Button>
        </Row>
      </Group>

      <Group label="Danger zone" tone="danger">
        <Row title="Freeze account" body="Hide your profile and posts. An admin can restore it later.">
          <Button variant="danger" size="sm" onClick={() => setConfirmFreeze(true)}>
            <Snowflake className="size-3.5" /> Freeze
          </Button>
        </Row>
      </Group>

      <Modal open={confirmFreeze} onClose={() => setConfirmFreeze(false)} title="Freeze your account?">
        <p className="text-sm leading-relaxed text-muted">You will be signed out and your account will be hidden until it is restored by an admin.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmFreeze(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={freezing}
            onClick={async () => {
              setFreezing(true)
              try {
                await api.delete('/user')
                tokens.clear()
                window.location.assign('/login')
              } catch (error) {
                toast(errorMessage(error), 'error')
                setFreezing(false)
              }
            }}
          >
            Freeze account
          </Button>
        </div>
      </Modal>
    </div>
  )
}
