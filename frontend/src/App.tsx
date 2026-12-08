import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { Logo, Spinner } from './components/ui'
import { useAuth } from './context/auth'
import { Confirm, Login, Signup } from './pages/Auth'
import { Feed } from './pages/Feed'
import { Messages } from './pages/Messages'
import { People } from './pages/People'
import { Profile } from './pages/Profile'
import { Settings } from './pages/Settings'

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-4">
        <Logo className="text-4xl" />
        <Spinner />
      </div>
    </div>
  )
}

function Private({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  return user ? children : <Navigate to="/login" replace />
}

function Public({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  return user ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Public><Login /></Public>} />
      <Route path="/signup" element={<Public><Signup /></Public>} />
      <Route path="/confirm" element={<Public><Confirm /></Public>} />
      <Route element={<Private><Shell /></Private>}>
        <Route index element={<Feed />} />
        <Route path="people" element={<People />} />
        <Route path="messages" element={<Messages />} />
        <Route path="u/:userId" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
