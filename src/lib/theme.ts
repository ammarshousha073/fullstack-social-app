import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

const KEY = 'orbit.theme'

function initial(): Theme {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

export function applyStoredTheme() {
  document.documentElement.classList.toggle('dark', initial() === 'dark')
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(KEY, theme)
  }, [theme])

  return { theme, toggle: () => setTheme((value) => (value === 'dark' ? 'light' : 'dark')), setTheme }
}
