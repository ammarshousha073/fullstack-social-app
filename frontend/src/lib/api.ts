import axios, { AxiosError } from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'

const ACCESS = 'orbit.access'
const REFRESH = 'orbit.refresh'

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS)
  },
  get refresh() {
    return localStorage.getItem(REFRESH)
  },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS, access)
    localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

export const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config) => {
  const token = tokens.access
  if (token && !config.headers.authorization) {
    config.headers.authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<boolean> | null = null

async function rotate(): Promise<boolean> {
  const refresh = tokens.refresh
  if (!refresh) return false
  try {
    const { data } = await axios.post(
      `${API_URL}/user/rotate-token`,
      {},
      { headers: { authorization: `Bearer ${refresh}` } },
    )
    tokens.set(data.data.access_token, data.data.refresh_token)
    return true
  } catch {
    return false
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined
    if (error.response?.status === 401 && original && !original._retry && tokens.refresh) {
      original._retry = true
      refreshing ??= rotate().finally(() => {
        refreshing = null
      })
      if (await refreshing) {
        original.headers.authorization = `Bearer ${tokens.access}`
        return api(original)
      }
      tokens.clear()
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as
      | { error_message?: string; message?: string; cause?: { issues?: { message: string }[] } }
      | undefined
    const issue = body?.cause?.issues?.[0]?.message
    return issue ?? body?.error_message ?? (typeof body?.message === 'string' ? body.message : fallback)
  }
  return fallback
}

export function assetUrl(key?: string | null) {
  if (!key) return undefined
  if (/^https?:\/\//.test(key)) return key
  return `${API_URL}/uploads/${key.split('/').map(encodeURIComponent).join('/')}`
}

export async function unwrap<T>(request: Promise<{ data: { data: T } }>): Promise<T> {
  const res = await request
  return res.data.data
}
