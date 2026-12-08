import { ArrowRight, Globe2, MessageCircle, ThumbsUp } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input, Logo } from '../components/ui'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage } from '../lib/api'

function PreviewCard() {
  return (
    <div className="relative mx-auto w-full max-w-[400px]" aria-hidden>
      <div className="absolute -right-4 -top-12 rotate-[2deg] rounded-2xl border border-paper/10 bg-paper/[0.06] px-4 py-3 text-sm text-paper/80 backdrop-blur">
        <span className="font-semibold text-paper">Sara</span> sent you a message
      </div>
      <div className="rounded-[22px] bg-paper p-5 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)]">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#2F7D5B] font-display text-sm font-semibold text-white">OK</span>
          <div>
            <p className="text-sm font-semibold">Omar Khaled</p>
            <p className="flex items-center gap-1 text-xs text-muted">
              2h · <Globe2 className="size-3" /> Everyone
            </p>
          </div>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed">Finally shipped realtime notifications at work. Sockets, Redis and a lot of coffee ☕️</p>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted">
          <span>👍❤️😂</span> 24 reactions
        </div>
        <div className="mt-3 grid grid-cols-2 border-t border-line pt-2 text-[13px] font-semibold text-muted">
          <span className="flex items-center justify-center gap-1.5 py-1.5 text-accent">
            <ThumbsUp className="size-3.5" /> Liked
          </span>
          <span className="flex items-center justify-center gap-1.5 py-1.5">
            <MessageCircle className="size-3.5" /> Comment
          </span>
        </div>
      </div>
    </div>
  )
}

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col">
        <Logo className="text-[28px] text-paper!" />
        <div className="my-auto py-12">
          <PreviewCard />
        </div>
        <div className="max-w-lg">
          <p className="font-display text-[52px] leading-[0.98] tracking-[-0.04em]">
            Your people,
            <br />
            <span className="text-accent">in one orbit.</span>
          </p>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-paper/65">
            Share moments with friends, react, reply and chat in real time. Built for the conversations that matter.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-48 -top-48 size-[560px] rounded-full border-[60px] border-paper/[0.035]" />
        <div className="pointer-events-none absolute right-[118px] top-[150px] size-4 rounded-full bg-accent" />
      </aside>

      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo className="lg:hidden" />
        <div className="rise m-auto w-full max-w-[400px] py-10">
          <h1 className="font-display text-[34px] leading-tight tracking-[-0.035em]">{title}</h1>
          <p className="mt-2 text-[15px] text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="text-center text-sm text-muted">{footer}</p>
      </main>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email.trim(), password)
      navigate('/')
    } catch (err) {
      const message = errorMessage(err, 'Invalid email or password')
      if (/confirm/i.test(message)) {
        navigate('/confirm', { state: { email: email.trim() } })
        return
      }
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to see what your friends are up to."
      footer={
        <>
          New here?{' '}
          <Link to="/signup" className="font-semibold text-ink hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm text-accent">{error}</p>}
        <Button variant="accent" size="lg" className="w-full" loading={loading}>
          Log in <ArrowRight className="size-4" />
        </Button>
      </form>
    </AuthLayout>
  )
}

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/

export function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', gender: '0', password: '', confirmPassword: '' })
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((value) => ({ ...value, [key]: event.target.value }))

  const errors = {
    firstName: form.firstName.trim().length < 2 ? 'Enter your first name' : '',
    lastName: form.lastName.trim().length < 2 ? 'Enter your last name' : '',
    phone: /^\+[1-9]\d{7,14}$/.test(form.phone.trim()) ? '' : 'Use international format, e.g. +201012345678',
    password: passwordRule.test(form.password) ? '' : '8–20 characters with upper & lower case, a number and a symbol',
    confirmPassword: form.confirmPassword && form.confirmPassword === form.password ? '' : 'Passwords do not match',
  }
  const valid = Object.values(errors).every((value) => !value)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (!valid) return
    setError('')
    setLoading(true)
    try {
      await api.post('/auth/signup', {
        username: `${form.firstName.trim()} ${form.lastName.trim()}`,
        email: form.email.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        password: form.password,
        confirmPassword: form.confirmPassword,
      })
      navigate('/confirm', { state: { email: form.email.trim() } })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const show = (key: keyof typeof errors) => (touched ? errors[key] || undefined : undefined)

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already a member?{' '}
          <Link to="/login" className="font-semibold text-ink hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" name="firstName" value={form.firstName} onChange={set('firstName')} error={show('firstName')} />
          <Input label="Last name" name="lastName" value={form.lastName} onChange={set('lastName')} error={show('lastName')} />
        </div>
        <Input label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <Input label="Phone" name="phone" placeholder="+20…" value={form.phone} onChange={set('phone')} error={show('phone')} />
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Gender</span>
            <select value={form.gender} onChange={set('gender')} className="h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-ink">
              <option value="0">Male</option>
              <option value="1">Female</option>
            </select>
          </label>
        </div>
        <Input label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={show('password')} hint="8–20 characters, mix of cases, a number and a symbol" />
        <Input label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={show('confirmPassword')} />
        {error && <p className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm text-accent">{error}</p>}
        <Button variant="accent" size="lg" className="w-full" loading={loading}>
          Create account <ArrowRight className="size-4" />
        </Button>
      </form>
    </AuthLayout>
  )
}

export function Confirm() {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const email = (location.state as { email?: string } | null)?.email ?? ''
  const [digits, setDigits] = useState(Array(6).fill(''))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (!email) navigate('/signup', { replace: true })
    refs.current[0]?.focus()
  }, [email, navigate])

  const code = digits.join('')

  const submit = async (otp = code) => {
    if (otp.length !== 6) return
    setError('')
    setLoading(true)
    try {
      await api.patch('/auth/confirm-email', { email, otp })
      toast('Email confirmed. Welcome aboard!')
      navigate('/login', { state: { email } })
    } catch (err) {
      setError(errorMessage(err, 'That code did not work'))
    } finally {
      setLoading(false)
    }
  }

  const update = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '')
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split('')
      const filled = Array.from({ length: 6 }, (_, i) => next[i] ?? '')
      setDigits(filled)
      refs.current[Math.min(next.length, 5)]?.focus()
      if (next.length === 6) void submit(filled.join(''))
      return
    }
    const next = [...digits]
    next[index] = clean
    setDigits(next)
    if (clean && index < 5) refs.current[index + 1]?.focus()
    if (next.join('').length === 6) void submit(next.join(''))
  }

  return (
    <AuthLayout
      title="Check your inbox"
      subtitle={`We sent a 6-digit code to ${email}.`}
      footer={
        <button
          className="font-semibold text-ink hover:underline"
          onClick={async () => {
            try {
              await api.patch('/auth/resend-confirm-email', { email })
              toast('A new code is on its way')
            } catch (err) {
              toast(errorMessage(err), 'error')
            }
          }}
        >
          Resend code
        </button>
      }
    >
      <div className="flex justify-between gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el
            }}
            value={digit}
            inputMode="numeric"
            maxLength={6}
            onChange={(event) => update(index, event.target.value)}
            onKeyDown={(event) => event.key === 'Backspace' && !digit && index > 0 && refs.current[index - 1]?.focus()}
            className="h-14 w-full rounded-xl border border-line bg-surface text-center font-display text-2xl font-semibold outline-none focus:border-ink focus:ring-4 focus:ring-ink/5"
            aria-label={`Digit ${index + 1}`}
          />
        ))}
      </div>
      {error && <p className="mt-4 rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm text-accent">{error}</p>}
      <Button variant="accent" size="lg" className="mt-6 w-full" loading={loading} disabled={code.length !== 6} onClick={() => submit()}>
        Confirm email
      </Button>
    </AuthLayout>
  )
}
