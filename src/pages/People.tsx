import { Check, Clock, MessageCircle, Search, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Button, Card, Empty, PageHeader, Segmented, Skeleton, Spinner } from '../components/ui'
import { useFriendActions } from '../lib/actions'
import { fullName, handle, timeAgo } from '../lib/format'
import { useFriendRequests, useFriends, usePeople } from '../lib/queries'

type Tab = 'find' | 'requests' | 'friends'

export function People() {
  const requests = useFriendRequests()
  const location = useLocation()
  const wanted = (location.state as { tab?: Tab } | null)?.tab
  const [tab, setTab] = useState<Tab>(() => wanted ?? ((requests.data?.length ?? 0) > 0 ? 'requests' : 'find'))
  useEffect(() => {
    if (wanted) setTab(wanted)
  }, [wanted, location.key])

  return (
    <div className="px-3 pb-6 sm:px-0">
      <PageHeader title="People" subtitle="Find friends, answer requests and keep up with your circle.">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'find', label: 'Discover' },
            { value: 'requests', label: 'Requests', count: requests.data?.length },
            { value: 'friends', label: 'Friends' },
          ]}
        />
      </PageHeader>
      <div className="mt-1">
        {tab === 'find' && <Discover />}
        {tab === 'requests' && <Requests />}
        {tab === 'friends' && <Friends />}
      </div>
    </div>
  )
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <Skeleton className="size-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-2.5 w-24" />
      </div>
      <Skeleton className="h-8 w-20 rounded-full" />
    </div>
  )
}

function Discover() {
  const [term, setTerm] = useState('')
  const [debounced, setDebounced] = useState('')
  const people = usePeople(debounced)
  const { send, accept, cancel } = useFriendActions()

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 300)
    return () => clearTimeout(id)
  }, [term])

  return (
    <Card>
      <div className="border-b border-line p-3">
        <div className="flex h-12 items-center gap-3 rounded-2xl border border-transparent bg-sunken px-4 transition focus-within:border-accent focus-within:bg-surface focus-within:ring-4 focus-within:ring-accent/15">
          <Search className="size-[18px] text-muted" />
          <input autoFocus value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by name or email" aria-label="Search people" className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint" />
          {people.isFetching && <Spinner className="size-4" />}
        </div>
      </div>
      {people.isLoading ? (
        <div className="divide-y divide-line">{[0, 1, 2, 3].map((key) => <RowSkeleton key={key} />)}</div>
      ) : people.data?.length === 0 ? (
        <Empty icon={<Search className="size-5" />} title="No one found" body="Try a different name or email." />
      ) : (
        <ul className="divide-y divide-line">
          {people.data?.map((person) => (
            <li key={person._id} className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-hover">
              <Avatar user={person} size={46} link />
              <div className="min-w-0 flex-1">
                <Link to={`/u/${person._id}`} className="block truncate font-semibold hover:underline">
                  {fullName(person)}
                </Link>
                <p className="truncate text-sm text-muted">{handle(person)}</p>
              </div>
              {person.isFriend ? (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-sunken px-3 text-[13px] font-semibold text-green">
                  <Check className="size-3.5" /> Friends
                </span>
              ) : person.friendRequest ? (
                person.friendRequest.sentByMe ? (
                  <Button variant="secondary" size="sm" onClick={() => cancel.mutate(person.friendRequest!._id)}>
                    <Clock className="size-3.5" /> Requested
                  </Button>
                ) : (
                  <Button variant="accent" size="sm" onClick={() => accept.mutate(person.friendRequest!._id)}>
                    Confirm
                  </Button>
                )
              ) : (
                <Button size="sm" loading={send.isPending && send.variables === person._id} onClick={() => send.mutate(person._id)}>
                  <UserPlus className="size-3.5" /> Add
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Requests() {
  const requests = useFriendRequests()
  const { accept, cancel } = useFriendActions()
  if (requests.isLoading)
    return (
      <Card className="divide-y divide-line">
        {[0, 1].map((key) => <RowSkeleton key={key} />)}
      </Card>
    )
  if (!requests.data?.length)
    return (
      <Card>
        <Empty icon={<UserPlus className="size-5" />} title="No pending requests" body="When someone wants to connect, you'll see it here." />
      </Card>
    )
  return (
    <Card>
      <ul className="divide-y divide-line">
        {requests.data.map((request) => (
          <li key={request._id} className="rise flex flex-wrap items-center gap-3.5 px-5 py-4 sm:flex-nowrap">
            <Avatar user={request.senderId} size={46} link />
            <div className="min-w-0 flex-1">
              <Link to={`/u/${request.senderId._id}`} className="block truncate font-semibold hover:underline">
                {fullName(request.senderId)}
              </Link>
              <p className="text-sm text-muted">Wants to be friends · {timeAgo(request.createdAt)}</p>
            </div>
            <div className="flex w-full gap-2 pl-[60px] sm:w-auto sm:pl-0">
              <Button variant="accent" size="sm" className="flex-1 sm:flex-none" loading={accept.isPending && accept.variables === request._id} onClick={() => accept.mutate(request._id)}>
                <Check className="size-3.5" /> Confirm
              </Button>
              <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => cancel.mutate(request._id)}>
                <X className="size-3.5" /> Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Friends() {
  const friends = useFriends()
  const navigate = useNavigate()
  if (friends.isLoading)
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <Card key={key} className="flex flex-col items-center p-5">
            <Skeleton className="size-[68px] rounded-full" />
            <Skeleton className="mt-4 h-3 w-24" />
            <Skeleton className="mt-5 h-8 w-full rounded-full" />
          </Card>
        ))}
      </div>
    )
  if (!friends.data?.length)
    return (
      <Card>
        <Empty icon={<Users className="size-5" />} title="No friends yet" body="Find people you know in Discover and send a request." />
      </Card>
    )
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {friends.data.map((friend) => (
        <Card key={friend._id} className="rise flex flex-col items-center p-5 text-center transition hover:-translate-y-0.5 hover:shadow-lift">
          <Avatar user={friend} size={68} link />
          <Link to={`/u/${friend._id}`} className="mt-3 line-clamp-1 font-semibold hover:underline">
            {fullName(friend)}
          </Link>
          <p className="line-clamp-1 text-xs text-muted">{handle(friend)}</p>
          <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => navigate(`/messages?with=${friend._id}`)}>
            <MessageCircle className="size-3.5" /> Message
          </Button>
        </Card>
      ))}
    </div>
  )
}
