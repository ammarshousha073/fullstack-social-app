import { Check, UserPlus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFriendActions } from '../lib/actions'
import { fullName, handle, timeAgo } from '../lib/format'
import { useFriendRequests, usePeople } from '../lib/queries'
import { Avatar, Card } from './ui'

export function RightRail() {
  const requests = useFriendRequests()
  const people = usePeople('')
  const { send, accept, cancel } = useFriendActions()
  const suggestions = (people.data ?? []).filter((person) => !person.isFriend && !person.friendRequest).slice(0, 4)

  return (
    <aside className="sticky top-0 hidden h-dvh w-[300px] shrink-0 flex-col gap-4 overflow-y-auto py-6 scroll-thin xl:flex">
      {(requests.data?.length ?? 0) > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-[15px] font-semibold">Friend requests</h3>
            <span className="rounded-full bg-accent-soft px-2 text-xs font-semibold leading-5 text-accent">{requests.data?.length}</span>
          </div>
          <ul className="flex flex-col gap-3">
            {requests.data?.slice(0, 4).map((request) => (
              <li key={request._id} className="flex items-center gap-3">
                <Avatar user={request.senderId} size={38} link />
                <div className="min-w-0 flex-1">
                  <Link to={`/u/${request.senderId._id}`} className="block truncate text-sm font-semibold hover:underline">
                    {fullName(request.senderId)}
                  </Link>
                  <p className="text-xs text-muted">{timeAgo(request.createdAt)}</p>
                </div>
                <button
                  onClick={() => accept.mutate(request._id)}
                  className="grid size-8 place-items-center rounded-full bg-ink text-paper hover:bg-ink/85"
                  aria-label="Accept"
                >
                  <Check className="size-4" />
                </button>
                <button
                  onClick={() => cancel.mutate(request._id)}
                  className="grid size-8 place-items-center rounded-full border border-line text-muted hover:text-ink"
                  aria-label="Decline"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-4">
        <h3 className="mb-3 font-display text-[15px] font-semibold">People you may know</h3>
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted">You're all caught up. New people will show up here.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {suggestions.map((person) => (
              <li key={person._id} className="flex items-center gap-3">
                <Avatar user={person} size={38} link />
                <div className="min-w-0 flex-1">
                  <Link to={`/u/${person._id}`} className="block truncate text-sm font-semibold hover:underline">
                    {fullName(person)}
                  </Link>
                  <p className="truncate text-xs text-muted">{handle(person)}</p>
                </div>
                <button
                  onClick={() => send.mutate(person._id)}
                  disabled={send.isPending}
                  className="grid size-8 place-items-center rounded-full border border-line text-ink hover:border-ink/40"
                  aria-label={`Add ${fullName(person)}`}
                >
                  <UserPlus className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link to="/people" className="mt-4 block text-sm font-medium text-accent hover:underline">
          See everyone
        </Link>
      </Card>

      <p className="px-2 text-xs leading-relaxed text-faint">
        orbit · built by Ammar Shousha
        <br />
        Node.js · Express · MongoDB · Socket.IO · React
      </p>
    </aside>
  )
}
