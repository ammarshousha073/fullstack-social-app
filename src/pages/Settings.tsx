import { LogOut, Moon, Snowflake, Sun } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Modal } from '../components/ui'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage, tokens } from '../lib/api'
import { useTheme } from '../lib/theme'

function Row({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div className="max-w-sm">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{body}</p>
      </div>
      {children}
    </div>
  )
}

export function Settings() {
  const { theme, toggle } = useTheme()
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [confirmFreeze, setConfirmFreeze] = useState(false)
  const [freezing, setFreezing] = useState(false)

  return (
    <div className="mx-auto max-w-[620px] px-3 py-4 sm:px-0 lg:py-6">
      <h1 className="mb-4 px-1 font-display text-2xl font-semibold tracking-tight">Settings</h1>
      <Card className="divide-y divide-line">
        <Row title="Appearance" body="Switch between the light and dark look.">
          <Button variant="secondary" size="sm" onClick={toggle}>
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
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
            <LogOut className="size-3.5" /> Log out all
          </Button>
        </Row>
        <Row title="Freeze account" body="Hide your profile and posts. An admin can restore it later.">
          <Button variant="danger" size="sm" onClick={() => setConfirmFreeze(true)}>
            <Snowflake className="size-3.5" /> Freeze
          </Button>
        </Row>
      </Card>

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
