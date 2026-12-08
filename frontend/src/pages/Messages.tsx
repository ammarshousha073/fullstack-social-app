import clsx from 'clsx'
import { ArrowLeft, MessageCircle, Plus, SendHorizontal, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Avatar, Button, Empty, IconButton, Input, Modal, Segmented, Skeleton, Spinner } from '../components/ui'
import { useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage, unwrap } from '../lib/api'
import { clockTime, fullName, idOf, timeAgo } from '../lib/format'
import { keys, useChats, useFriends } from '../lib/queries'
import { getSocket } from '../lib/socket'
import type { Chat, Message, User } from '../lib/types'

export function Messages() {
  const [params, setParams] = useSearchParams()
  const withUser = params.get('with')
  const groupId = params.get('group')
  const [composing, setComposing] = useState(false)
  const open = Boolean(withUser || groupId)

  return (
    <div className="h-[calc(100dvh-7.5rem)] md:h-dvh md:py-6">
      <div className="flex h-full overflow-hidden border-line bg-surface md:rounded-[24px] md:border md:shadow-card">
        <aside className={clsx('flex w-full flex-col border-line md:w-[320px] md:border-r', open && 'hidden md:flex')}>
          <header className="flex items-center justify-between px-5 pb-3 pt-5">
            <div>
              <h1 className="font-display text-[24px] leading-tight tracking-[-0.03em]">Messages</h1>
              <p className="text-xs text-muted">Chats and groups, in real time</p>
            </div>
            <button
              onClick={() => setComposing(true)}
              className="grid size-10 place-items-center rounded-full bg-accent text-accent-ink transition hover:brightness-105 active:scale-95"
              aria-label="New conversation"
              title="New conversation"
            >
              <Plus className="size-[18px]" strokeWidth={2.4} />
            </button>
          </header>
          <Inbox activeUser={withUser} activeGroup={groupId} onPick={(next) => setParams(next)} />
        </aside>

        <section className={clsx('min-w-0 flex-1 flex-col', open ? 'flex' : 'hidden md:flex')}>
          {withUser ? (
            <Conversation key={`u-${withUser}`} userId={withUser} onBack={() => setParams({})} />
          ) : groupId ? (
            <Conversation key={`g-${groupId}`} groupId={groupId} onBack={() => setParams({})} />
          ) : (
            <div className="m-auto">
              <Empty
                icon={<MessageCircle className="size-5" />}
                title="Your messages"
                body="Pick a conversation or start a new one with a friend or a group."
                action={
                  <Button variant="accent" onClick={() => setComposing(true)}>
                    <Plus className="size-4" /> New message
                  </Button>
                }
              />
            </div>
          )}
        </section>
      </div>
      {composing && (
        <NewConversation
          onClose={() => setComposing(false)}
          onDirect={(id) => {
            setComposing(false)
            setParams({ with: id })
          }}
          onGroup={(id) => {
            setComposing(false)
            setParams({ group: id })
          }}
        />
      )}
    </div>
  )
}

function Inbox({ activeUser, activeGroup, onPick }: { activeUser: string | null; activeGroup: string | null; onPick: (params: Record<string, string>) => void }) {
  const me = useMe()
  const chats = useChats()

  if (chats.isLoading)
    return (
      <div className="space-y-1 px-3">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="flex items-center gap-3 p-2.5">
            <Skeleton className="size-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-2.5 w-40" />
            </div>
          </div>
        ))}
      </div>
    )
  if (!chats.data?.length)
    return <Empty icon={<MessageCircle className="size-5" />} title="No conversations yet" body="Start one with a friend, or create a group." />

  return (
    <ul className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3 scroll-thin">
      {chats.data.map((chat) => {
        const other = chat.participants.find((person) => person._id !== me._id)
        const isGroup = Boolean(chat.group)
        const last = chat.messages.at(-1)
        const active = isGroup ? activeGroup === chat._id : activeUser === other?._id
        return (
          <li key={chat._id}>
            <button
              onClick={() => onPick(isGroup ? { group: chat._id } : { with: other?._id ?? '' })}
              className={clsx('flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition', active ? 'bg-accent-soft' : 'hover:bg-hover')}
            >
              {isGroup ? (
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-paper">
                  <Users className="size-5" />
                </span>
              ) : (
                <Avatar user={other} size={48} />
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[15px] font-semibold">{isGroup ? chat.group : fullName(other)}</span>
                  <span className="shrink-0 text-xs text-faint">{timeAgo(chat.updatedAt)}</span>
                </span>
                <span className="block truncate text-[13px] text-muted">
                  {last ? `${idOf(last.createdBy) === me._id ? 'You: ' : ''}${last.content}` : isGroup ? `${chat.participants.length} members` : 'Say hello'}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Conversation({ userId, groupId, onBack }: { userId?: string; groupId?: string; onBack: () => void }) {
  const me = useMe()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  const [extra, setExtra] = useState<Message[]>([])
  const bottom = useRef<HTMLDivElement>(null)

  const chat = useQuery({
    queryKey: ['conversation', userId ?? groupId],
    queryFn: async () => {
      try {
        return await unwrap<Chat>(api.get(userId ? `/chat/${userId}` : `/chat/group/${groupId}`, { params: { size: 60 } }))
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) return null
        throw error
      }
    },
  })

  const friend = useQuery({
    queryKey: keys.profile(userId ?? ''),
    enabled: Boolean(userId),
    queryFn: () => unwrap<User>(api.get(`/user/${userId}/profile`)),
  })

  const people = useMemo(() => {
    const map = new Map<string, User>()
    chat.data?.participants?.forEach((person) => typeof person === 'object' && map.set(person._id, person))
    chat.data?.messages?.forEach((message) => typeof message.createdBy === 'object' && map.set(message.createdBy._id, message.createdBy))
    if (friend.data) map.set(friend.data._id, friend.data)
    map.set(me._id, me)
    return map
  }, [chat.data, friend.data, me])

  useEffect(() => {
    const socket = getSocket()
    if (groupId && chat.data?.roomId) socket.emit('join_room', { roomId: chat.data.roomId })
    const onMessage = (payload: { content: string; from?: User; groupId?: string }) => {
      const fromId = payload.from?._id
      const matches = groupId ? payload.groupId === groupId : !payload.groupId && fromId === userId
      if (matches && fromId) setExtra((list) => [...list, { content: payload.content, createdBy: payload.from ?? fromId, createdAt: new Date().toISOString() }])
    }
    const onError = (error: { message?: string }) => toast(error?.message ?? 'Message could not be sent', 'error')
    socket.on('newMessage', onMessage)
    socket.on('custom_connect_error', onError)
    return () => {
      socket.off('newMessage', onMessage)
      socket.off('custom_connect_error', onError)
    }
  }, [groupId, userId, chat.data?.roomId, toast])

  const messages = [...(chat.data?.messages ?? []), ...extra]

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  const send = () => {
    const content = text.trim()
    if (!content) return
    const socket = getSocket()
    if (userId) socket.emit('sendMessage', { content, sendTo: userId })
    else socket.emit('sendGroupMessage', { content, groupId })
    setExtra((list) => [...list, { content, createdBy: me._id, createdAt: new Date().toISOString() }])
    setText('')
    setTimeout(() => void queryClient.invalidateQueries({ queryKey: keys.chats }), 400)
  }

  const title = groupId ? chat.data?.group ?? 'Group' : fullName(friend.data)

  return (
    <>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 md:px-5">
        <IconButton label="Back" onClick={onBack} className="-ml-1 md:hidden">
          <ArrowLeft className="size-5" />
        </IconButton>
        {groupId ? (
          <span className="grid size-10 place-items-center rounded-2xl bg-ink text-paper">
            <Users className="size-4" />
          </span>
        ) : (
          <Avatar user={friend.data} size={40} link />
        )}
        <div className="min-w-0">
          {userId ? (
            <Link to={`/u/${userId}`} className="block truncate font-semibold hover:underline">
              {title}
            </Link>
          ) : (
            <p className="truncate font-semibold">{title}</p>
          )}
          <p className="flex items-center gap-1.5 text-xs text-muted">
            {!groupId && <span className="size-1.5 rounded-full bg-green" />}
            {groupId ? `${chat.data?.participants.length ?? 0} members` : 'Friends on orbit'}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-paper/40 px-4 py-5 scroll-thin md:px-6">
        {chat.isLoading ? (
          <Spinner className="mx-auto" />
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            {!groupId && <Avatar user={friend.data} size={72} />}
            <p className="mt-3 font-display text-lg font-semibold">{title}</p>
            <p className="text-sm text-muted">No messages yet. Say hi 👋</p>
          </div>
        ) : (
          <ol className="flex flex-col gap-1">
            {messages.map((message, index) => {
              const senderId = idOf(message.createdBy)
              const mine = senderId === me._id
              const prev = messages[index - 1]
              const firstOfRun = !prev || idOf(prev.createdBy) !== senderId
              const sender = people.get(senderId)
              return (
                <li key={message._id ?? `x-${index}`} className={clsx('rise flex items-end gap-2', mine ? 'justify-end' : 'justify-start', firstOfRun && index > 0 && 'mt-3')}>
                  {!mine && <span className="w-7">{firstOfRun && <Avatar user={sender} size={28} />}</span>}
                  <div className={clsx('max-w-[72%]', mine && 'text-right')}>
                    {groupId && !mine && firstOfRun && <p className="mb-0.5 pl-3 text-[11px] font-medium text-muted">{sender?.firstName ?? 'Member'}</p>}
                    <p
                      className={clsx(
                        'inline-block whitespace-pre-wrap break-words rounded-[20px] px-3.5 py-2 text-left text-[15px] leading-snug',
                        mine ? 'rounded-br-md bg-accent text-accent-ink' : 'rounded-bl-md border border-line bg-surface text-ink',
                      )}
                      title={clockTime(message.createdAt)}
                    >
                      {message.content}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
        <div ref={bottom} />
      </div>

      <footer className="border-t border-line p-3 md:px-5">
        <div className="flex items-center gap-2 rounded-full border border-line bg-paper pl-5 pr-1.5 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Write a message…"
            aria-label="Message"
            className="h-11 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <button onClick={send} disabled={!text.trim()} className="grid size-10 place-items-center rounded-full bg-accent text-accent-ink transition active:scale-90 disabled:bg-sunken disabled:text-faint" aria-label="Send">
            <SendHorizontal className="size-4" />
          </button>
        </div>
      </footer>
    </>
  )
}

function NewConversation({ onClose, onDirect, onGroup }: { onClose: () => void; onDirect: (id: string) => void; onGroup: (id: string) => void }) {
  const friends = useFriends()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'direct' | 'group'>('direct')
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>([])

  const create = useMutation({
    mutationFn: () => unwrap<Chat>(api.post('/chat/group', { group: name.trim(), participants: picked })),
    onSuccess: async (chat) => {
      await queryClient.invalidateQueries({ queryKey: keys.chats })
      onGroup(chat._id)
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  return (
    <Modal open onClose={onClose} title="New conversation">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'direct', label: 'Message a friend' },
          { value: 'group', label: 'Create group' },
        ]}
      />
      {mode === 'group' && (
        <div className="mt-4">
          <Input label="Group name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Weekend plans" />
        </div>
      )}
      <div className="mt-4 max-h-72 overflow-y-auto scroll-thin">
        {friends.isLoading ? (
          <Spinner className="mx-auto" />
        ) : !friends.data?.length ? (
          <p className="py-6 text-center text-sm text-muted">Add friends first to start chatting.</p>
        ) : (
          <ul className="space-y-1">
            {friends.data.map((friend) => {
              const selected = picked.includes(friend._id)
              return (
                <li key={friend._id}>
                  <button
                    onClick={() => (mode === 'direct' ? onDirect(friend._id) : setPicked((list) => (selected ? list.filter((id) => id !== friend._id) : [...list, friend._id])))}
                    className={clsx('flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-hover', selected && 'bg-accent-soft')}
                  >
                    <Avatar user={friend} size={38} />
                    <span className="flex-1 text-sm font-medium">{fullName(friend)}</span>
                    {mode === 'group' && (
                      <span className={clsx('grid size-5 place-items-center rounded-full border-2', selected ? 'border-accent bg-accent' : 'border-line-strong')}>
                        {selected && <span className="size-1.5 rounded-full bg-accent-ink" />}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {mode === 'group' && (
        <Button variant="accent" className="mt-5 w-full" disabled={name.trim().length < 2 || picked.length === 0} loading={create.isPending} onClick={() => create.mutate()}>
          Create group{picked.length ? ` with ${picked.length}` : ''}
        </Button>
      )}
    </Modal>
  )
}
