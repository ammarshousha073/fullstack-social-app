import { Check, Clock, MessageCircle, Search, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Button, Card, Empty, Segmented, Spinner } from '../components/ui'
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
    <div className="mx-auto max-w-[620px] px-3 py-4 sm:px-0 lg:py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">People</h1>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'find', label: 'Discover' },
            { value: 'requests', label: 'Requests', count: requests.data?.length },
            { value: 'friends', label: 'Friends' },
          ]}
        />
      </div>
      {tab === 'find' && <Discover />}
      {tab === 'requests' && <Requests />}
      {tab === 'friends' && <Friends />}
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
        <div className="flex h-11 items-center gap-2.5 rounded-xl bg-sunken px-3.5">
          <Search className="size-4 text-muted" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by name or email" className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint" />
          {people.isFetching && <Spinner className="size-4" />}
        </div>
      </div>
      {people.data?.length === 0 ? (
        <Empty icon={<Search className="size-5" />} title="No one found" body="Try a different name or email." />
      ) : (
        <ul className="divide-y divide-line">
          {people.data?.map((person) => (
            <li key={person._id} className="flex items-center gap-3 px-4 py-3">
              <Avatar user={person} size={46} link />
              <div className="min-w-0 flex-1">
                <Link to={`/u/${person._id}`} className="block truncate font-semibold hover:underline">
                  {fullName(person)}
                </Link>
                <p className="truncate text-sm text-muted">{handle(person)}</p>
              </div>
              {person.isFriend ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-green">
                  <Check className="size-4" /> Friends
                </span>
              ) : person.friendRequest ? (
                person.friendRequest.sentByMe ? (
                  <Button variant="secondary" size="sm" onClick={() => cancel.mutate(person.friendRequest!._id)}>
                    <Clock className="size-3.5" /> Requested
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => accept.mutate(person.friendRequest!._id)}>
                    Accept
                  </Button>
                )
              ) : (
                <Button variant="secondary" size="sm" onClick={() => send.mutate(person._id)}>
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
  if (requests.isLoading) return <Spinner className="mx-auto mt-10" />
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
          <li key={request._id} className="flex items-center gap-3 px-4 py-3.5">
            <Avatar user={request.senderId} size={46} link />
            <div className="min-w-0 flex-1">
              <Link to={`/u/${request.senderId._id}`} className="block truncate font-semibold hover:underline">
                {fullName(request.senderId)}
              </Link>
              <p className="text-sm text-muted">Sent {timeAgo(request.createdAt)}</p>
            </div>
            <Button size="sm" onClick={() => accept.mutate(request._id)}>
              <Check className="size-3.5" /> Accept
            </Button>
            <Button variant="ghost" size="sm" onClick={() => cancel.mutate(request._id)} aria-label="Decline">
              <X className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Friends() {
  const friends = useFriends()
  const navigate = useNavigate()
  if (friends.isLoading) return <Spinner className="mx-auto mt-10" />
  if (!friends.data?.length)
    return (
      <Card>
        <Empty icon={<Users className="size-5" />} title="No friends yet" body="Find people you know in Discover and send a request." />
      </Card>
    )
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {friends.data.map((friend) => (
        <Card key={friend._id} className="flex flex-col items-center p-5 text-center">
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
