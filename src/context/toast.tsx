import clsx from 'clsx'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

interface Toast {
  id: number
  text: string
  tone: 'default' | 'error'
}

const ToastContext = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])

  const push = useCallback((text: string, tone: Toast['tone'] = 'default') => {
    const id = Date.now() + Math.random()
    setItems((current) => [...current.slice(-2), { id, text, tone }])
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 3600)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={clsx(
              'rise pointer-events-auto max-w-sm rounded-full px-4 py-2.5 text-sm font-medium shadow-card',
              item.tone === 'error' ? 'bg-accent text-accent-ink' : 'bg-ink text-paper',
            )}
          >
            {item.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
