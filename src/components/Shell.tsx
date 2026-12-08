import clsx from 'clsx'
import { Home, LogOut, MessageCircle, Moon, Search, Settings, Sun, User as UserIcon, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth, useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { fullName, handle } from '../lib/format'
import { keys, useFriendRequests } from '../lib/queries'
import { getSocket } from '../lib/socket'
import { useTheme } from '../lib/theme'
import { Avatar, Logo } from './ui'
import { RightRail } from './RightRail'

export function Shell() {
  const me = useMe()
  const { logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const requests = useFriendRequests()
  const [unread, setUnread] = useState(0)
  const requestCount = requests.data?.length ?? 0

  useEffect(() => {
    const socket = getSocket()
    const onMessage = (payload: { content: string; from?: { firstName?: string }; groupId?: string }) => {
      void queryClient.invalidateQueries({ queryKey: keys.chats })
      if (!location.pathname.startsWith('/messages')) {
        setUnread((value) => value + 1)
        toast(`${payload.from?.firstName ?? 'Someone'}: ${payload.content}`)
      }
    }
    const onLike = () => {
      void queryClient.invalidateQueries({ queryKey: ['posts'] })
      toast('Someone reacted to your post')
    }
    socket.on('newMessage', onMessage)
    socket.on('likePost', onLike)
    return () => {
      socket.off('newMessage', onMessage)
      socket.off('likePost', onLike)
    }
  }, [location.pathname, queryClient, toast])

  useEffect(() => {
    if (location.pathname.startsWith('/messages')) setUnread(0)
  }, [location.pathname])

  const nav = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/people', label: 'People', icon: Users, badge: requestCount },
    { to: '/messages', label: 'Messages', icon: MessageCircle, badge: unread },
    { to: `/u/${me._id}`, label: 'Profile', icon: UserIcon },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1280px] gap-6 px-0 sm:px-4 lg:px-6">
      <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col py-6 lg:flex">
        <Link to="/" className="mb-8 px-3">
          <Logo />
        </Link>
        <nav className="flex flex-col gap-0.5">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'group flex h-11 items-center gap-3.5 rounded-full px-3.5 text-[15px] transition',
                  isActive ? 'bg-surface font-semibold text-ink shadow-card' : 'text-muted hover:bg-sunken hover:text-ink',
                )
              }
            >
              <item.icon className="size-[19px]" strokeWidth={2} />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold leading-5 text-accent-ink">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={() => navigate('/people')}
          className="mt-6 flex h-11 items-center gap-3 rounded-full border border-line px-3.5 text-left text-sm text-muted transition hover:border-ink/30 hover:text-ink"
        >
          <Search className="size-4" />
          Find people
        </button>

        <div className="mt-auto flex items-center gap-3 rounded-2xl p-2">
          <Avatar user={me} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{fullName(me)}</p>
            <p className="truncate text-xs text-muted">{handle(me)}</p>
          </div>
          <button onClick={toggle} className="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <button
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
            className="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
            aria-label="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 lg:pb-10">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link to="/">
            <Logo className="text-[22px]" />
          </Link>
          <div className="flex items-center gap-1">
            <button onClick={toggle} className="grid size-9 place-items-center rounded-full text-muted hover:bg-sunken" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
            </button>
            <Link to={`/u/${me._id}`}>
              <Avatar user={me} size={32} />
            </Link>
          </div>
        </header>
        <Outlet />
      </main>

      <RightRail />

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {nav.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => clsx('relative flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px]', isActive ? 'text-ink' : 'text-faint')}
          >
            <item.icon className="size-5" />
            {item.label}
            {item.badge ? <span className="absolute right-[calc(50%-18px)] top-2 size-2 rounded-full bg-accent" /> : null}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
