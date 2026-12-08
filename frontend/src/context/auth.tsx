import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, tokens, unwrap } from '../lib/api'
import type { User } from '../lib/types'
import { connectSocket, disconnectSocket } from '../lib/socket'

interface AuthState {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: (everywhere?: boolean) => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(tokens.access))
  const queryClient = useQueryClient()

  const refresh = useCallback(async () => {
    if (!tokens.access) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await unwrap<User>(api.get('/user'))
      setUser(me)
      connectSocket()
    } catch {
      tokens.clear()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await unwrap<{ access_token: string; refresh_token: string }>(
        api.post('/auth/login', { email, password }),
      )
      tokens.set(data.access_token, data.refresh_token)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(
    async (everywhere = false) => {
      try {
        await api.post('/user/logout', { action: everywhere ? 'ALL' : 'DEVICE' })
      } catch {
        /* the session is cleared locally either way */
      }
      tokens.clear()
      disconnectSocket()
      queryClient.clear()
      setUser(null)
    },
    [queryClient],
  )

  const value = useMemo(
    () => ({ user, loading, login, logout, refresh, setUser }),
    [user, loading, login, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function useMe() {
  const { user } = useAuth()
  if (!user) throw new Error('No signed in user')
  return user
}
