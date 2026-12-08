import { ArrowRight, UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMe } from '../context/auth'
import { assetUrl } from '../lib/api'
import { useFriendActions } from '../lib/actions'
import { fullName, handle, timeAgo } from '../lib/format'
import { useFriendRequests, useFriends, usePeople } from '../lib/queries'
import { Avatar, Button, Card, Skeleton } from './ui'

function Section({ title, count, action, children }: { title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="font-display text-[16px] tracking-[-0.01em]">{title}</h2>
        {count ? <span className="rounded-full bg-accent-soft px-2 text-xs font-bold leading-5 text-accent">{count}</span> : null}
        <div className="ml-auto">{action}</div>
      </div>
      {children}
    </Card>
  )
}

function ProfileSummary() {
  const me = useMe()
  const friends = useFriends()
  const requests = useFriendRequests()
  const cover = assetUrl(me.coverImage?.[0])

  return (
    <Card className="overflow-hidden">
      <div className="h-[72px] bg-sunken" style={cover ? { backgroundImage: `url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        {!cover && <div className="size-full bg-[radial-gradient(120%_140%_at_100%_0%,var(--accent-soft),transparent_60%)]" />}
      </div>
      <div className="px-5 pb-5">
        <div className="-mt-7 flex items-end justify-between">
          <Avatar user={me} size={60} ring link />
          <Link to={`/u/${me._id}`} className="mb-1 inline-flex items-center gap-1 text-[13px] font-semibold text-muted transition hover:text-ink">
            View profile <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <p className="mt-3 truncate font-display text-[17px] tracking-[-0.01em]">{fullName(me)}</p>
        <p className="truncate text-sm text-muted">{handle(me)}</p>
        <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl bg-sunken/70 py-2.5 text-center">
          <Link to="/people" state={{ tab: 'friends' }} className="group">
            <span className="block font-display text-lg tabular-nums">{friends.data?.length ?? '–'}</span>
            <span className="text-xs text-muted group-hover:text-ink">Friends</span>
          </Link>
          <Link to="/people" state={{ tab: 'requests' }} className="group">
            <span className="block font-display text-lg tabular-nums">{requests.data?.length ?? '–'}</span>
            <span className="text-xs text-muted group-hover:text-ink">Requests</span>
          </Link>
        </div>
      </div>
    </Card>
  )
}

export function RightRail() {
  const requests = useFriendRequests()
  const people = usePeople('')
  const { send, accept, cancel } = useFriendActions()
  const [sent, setSent] = useState<string[]>([])
  const suggestions = (people.data ?? []).filter((person) => !person.isFriend && (!person.friendRequest || sent.includes(person._id))).slice(0, 4)
  const pending = requests.data ?? []

  return (
    <aside className="sticky top-0 hidden h-dvh w-[320px] shrink-0 flex-col gap-4 overflow-y-auto py-6 no-scrollbar xl:flex" aria-label="Discover">
      <ProfileSummary />

      {pending.length > 0 && (
        <Section title="Friend requests" count={pending.length}>
          <ul className="flex flex-col gap-4">
            {pending.slice(0, 3).map((request) => (
              <li key={request._id} className="rise">
                <div className="flex items-center gap-3">
                  <Avatar user={request.senderId} size={42} link />
                  <div className="min-w-0 flex-1">
                    <Link to={`/u/${request.senderId._id}`} className="block truncate text-sm font-semibold hover:underline">
                      {fullName(request.senderId)}
                    </Link>
                    <p className="text-xs text-muted">Sent you a request · {timeAgo(request.createdAt)}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 pl-[54px]">
                  <Button size="sm" variant="accent" loading={accept.isPending && accept.variables === request._id} onClick={() => accept.mutate(request._id)}>
                    Confirm
                  </Button>
                  <Button size="sm" variant="secondary" disabled={cancel.isPending && cancel.variables === request._id} onClick={() => cancel.mutate(request._id)}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {pending.length > 3 && (
            <Link to="/people" state={{ tab: 'requests' }} className="mt-4 block text-sm font-semibold text-accent hover:underline">
              See all {pending.length} requests
            </Link>
          )}
        </Section>
      )}

      <Section
        title="People you may know"
        action={
          <Link to="/people" className="text-[13px] font-semibold text-accent hover:underline">
            See all
          </Link>
        }
      >
        {people.isLoading ? (
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : suggestions.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted">You’re all caught up. New people will show up here as orbit grows.</p>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {suggestions.map((person) => {
              const requested = sent.includes(person._id) || Boolean(person.friendRequest)
              return (
                <li key={person._id} className="flex items-center gap-3">
                  <Avatar user={person} size={40} link />
                  <div className="min-w-0 flex-1">
                    <Link to={`/u/${person._id}`} className="block truncate text-sm font-semibold hover:underline">
                      {fullName(person)}
                    </Link>
                    <p className="truncate text-xs text-muted">{handle(person)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={requested ? 'secondary' : 'primary'}
                    disabled={requested || (send.isPending && send.variables === person._id)}
                    onClick={() => {
                      setSent((list) => [...list, person._id])
                      send.mutate(person._id, { onError: () => setSent((list) => list.filter((id) => id !== person._id)) })
                    }}
                    aria-label={requested ? `Request sent to ${fullName(person)}` : `Add ${fullName(person)}`}
                  >
                    {requested ? (
                      'Requested'
                    ) : (
                      <>
                        <UserPlus className="size-3.5" /> Add
                      </>
                    )}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <footer className="px-2 pb-2 text-xs leading-relaxed text-faint">
        <span className="font-display font-bold text-muted">
          orbit<span className="text-accent">.</span>
        </span>{' '}
        · Built by Ammar Shousha · © {new Date().getFullYear()}
      </footer>
    </aside>
  )
}
