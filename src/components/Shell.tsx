import clsx from 'clsx'
import { Home, LogOut, MessageCircle, Moon, MoreHorizontal, PenSquare, Plus, Search, Settings, Sun, User as UserIcon, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth, useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { fullName, handle } from '../lib/format'
import { keys, useFriendRequests } from '../lib/queries'
import { getSocket } from '../lib/socket'
import { useTheme } from '../lib/theme'
import { Avatar, Button, IconButton, Logo, LogoMark, Menu, MenuItem } from './ui'
import { RightRail } from './RightRail'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: number }

function Badge({ count, dot }: { count?: number; dot?: boolean }) {
  if (!count) return null
  if (dot) return <span className="absolute right-3 top-2.5 size-2 rounded-full bg-accent ring-2 ring-paper" />
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold tabular-nums text-accent-ink">
      {count > 99 ? '99+' : count}
    </span>
  )
}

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

  const nav: NavItem[] = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/people', label: 'People', icon: Users, badge: requestCount },
    { to: '/messages', label: 'Messages', icon: MessageCircle, badge: unread },
    { to: `/u/${me._id}`, label: 'Profile', icon: UserIcon },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]

  const wide = location.pathname.startsWith('/messages')
  const compose = () => navigate('/', { state: { compose: Date.now() } })
  const signOut = async () => {
    await logout()
    navigate('/login')
  }

  const accountMenu = (close: () => void) => (
    <>
      <div className="mb-1 flex items-center gap-3 border-b border-line px-3 pb-3 pt-2">
        <Avatar user={me} size={36} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{fullName(me)}</p>
          <p className="truncate text-xs text-muted">{handle(me)}</p>
        </div>
      </div>
      <MenuItem icon={<UserIcon className="size-[18px]" />} onClick={() => (close(), navigate(`/u/${me._id}`))}>
        View profile
      </MenuItem>
      <MenuItem icon={<Settings className="size-[18px]" />} onClick={() => (close(), navigate('/settings'))}>
        Settings
      </MenuItem>
      <MenuItem icon={theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />} onClick={() => (close(), toggle())}>
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </MenuItem>
      <div className="my-1 h-px bg-line" />
      <MenuItem icon={<LogOut className="size-[18px]" />} tone="danger" onClick={() => (close(), void signOut())}>
        Log out
      </MenuItem>
    </>
  )

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1320px] justify-center gap-6 md:px-5 lg:gap-10 lg:px-8">
      <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col items-center py-6 md:flex lg:w-[248px] lg:items-stretch">
        <Link to="/" className="mb-9 flex h-10 items-center px-1 lg:px-3" aria-label="orbit home">
          <Logo className="hidden lg:inline-flex" />
          <LogoMark size={32} className="text-ink lg:hidden" />
        </Link>

        <nav className="flex flex-col gap-1" aria-label="Main">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) =>
                clsx(
                  'group relative flex h-12 w-12 items-center justify-center gap-4 rounded-2xl text-[15px] transition-[background,color] duration-150 lg:w-auto lg:justify-start lg:px-3.5',
                  isActive ? 'bg-surface font-semibold text-ink shadow-card ring-1 ring-line' : 'text-muted hover:bg-hover hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={clsx('size-[21px] shrink-0 transition-transform duration-150 group-active:scale-90', isActive && 'text-accent')} strokeWidth={isActive ? 2.3 : 1.9} />
                  <span className="hidden flex-1 lg:inline">{item.label}</span>
                  <span className="hidden lg:inline">
                    <Badge count={item.badge} />
                  </span>
                  {item.badge ? <span className="absolute right-2 top-2 size-2 rounded-full bg-accent ring-2 ring-paper lg:hidden" /> : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <Button variant="accent" size="lg" onClick={compose} className="mt-6 hidden w-full lg:inline-flex">
          <PenSquare className="size-[18px]" />
          New post
        </Button>
        <button
          onClick={compose}
          className="mt-6 grid size-12 place-items-center rounded-2xl bg-accent text-accent-ink transition hover:brightness-105 active:scale-95 lg:hidden"
          aria-label="New post"
          title="New post"
        >
          <Plus className="size-5" strokeWidth={2.4} />
        </button>

        <button
          onClick={() => navigate('/people')}
          className="mt-3 hidden h-11 items-center gap-3 rounded-full border border-line px-4 text-left text-sm text-faint transition hover:border-line-strong hover:text-muted lg:flex"
        >
          <Search className="size-4" />
          Search people
        </button>

        <div className="mt-auto w-full">
          <Menu
            align="left"
            className="bottom-full mb-2 w-[248px]"
            trigger={({ toggle: open, open: isOpen }) => (
              <button
                onClick={open}
                className={clsx(
                  'flex w-full items-center justify-center gap-3 rounded-2xl p-1.5 text-left transition hover:bg-hover lg:justify-start lg:p-2',
                  isOpen && 'bg-hover',
                )}
                aria-label="Account menu"
              >
                <Avatar user={me} size={40} />
                <span className="hidden min-w-0 flex-1 lg:block">
                  <span className="block truncate text-sm font-semibold">{fullName(me)}</span>
                  <span className="block truncate text-xs text-muted">{handle(me)}</span>
                </span>
                <MoreHorizontal className="hidden size-[18px] text-muted lg:block" />
              </button>
            )}
          >
            {accountMenu}
          </Menu>
        </div>
      </aside>

      <main className={clsx('min-w-0 flex-1', wide ? 'max-w-[980px] pb-16 md:pb-0' : 'max-w-[640px] pb-28 md:pb-10')}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/85 px-4 backdrop-blur-xl md:hidden">
          <Link to="/" aria-label="orbit home">
            <Logo className="text-[21px]" />
          </Link>
          <div className="flex items-center gap-0.5">
            <IconButton label="Search people" onClick={() => navigate('/people')}>
              <Search className="size-[20px]" />
            </IconButton>
            <Menu
              trigger={({ toggle: open }) => (
                <button onClick={open} className="ml-1 rounded-full" aria-label="Account menu">
                  <Avatar user={me} size={32} />
                </button>
              )}
              className="w-[240px]"
            >
              {accountMenu}
            </Menu>
          </div>
        </header>
        <div key={location.pathname} className="fade-in">
          <Outlet />
        </div>
      </main>

      {!wide && <RightRail />}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Main">
        <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
          {[nav[0], nav[1]].map((item) => (
            <MobileTab key={item.to} item={item} />
          ))}
          <button onClick={compose} className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-ink shadow-lift transition active:scale-90" aria-label="New post">
            <Plus className="size-6" strokeWidth={2.4} />
          </button>
          {[nav[2], nav[3]].map((item) => (
            <MobileTab key={item.to} item={item} />
          ))}
        </div>
      </nav>
    </div>
  )
}

function MobileTab({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-label={item.label}
      className={({ isActive }) => clsx('relative grid h-12 w-14 place-items-center rounded-2xl transition active:scale-90', isActive ? 'text-ink' : 'text-faint')}
    >
      {({ isActive }) => (
        <>
          <item.icon className="size-[23px]" strokeWidth={isActive ? 2.4 : 1.9} />
          {isActive && <span className="absolute bottom-0.5 size-1 rounded-full bg-accent" />}
          <Badge count={item.badge} dot />
        </>
      )}
    </NavLink>
  )
}
