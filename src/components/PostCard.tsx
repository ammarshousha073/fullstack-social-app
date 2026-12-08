import clsx from 'clsx'
import { ChevronLeft, ChevronRight, MessageCircle, MoreHorizontal, Pencil, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { api, assetUrl, errorMessage } from '../lib/api'
import { fullName, timeAgo } from '../lib/format'
import { Emoji, type EmojiValue, type Paginated, type Post, type PrivacyValue } from '../lib/types'
import { Comments } from './Comments'
import { privacyOptions } from './Composer'
import { Avatar, Button, Card, Modal, Textarea } from './ui'

export const reactionMeta: Record<EmojiValue, { glyph: string; label: string; color: string }> = {
  [Emoji.LIKE]: { glyph: '👍', label: 'Like', color: 'text-[#3b5ba9]' },
  [Emoji.LOVE]: { glyph: '❤️', label: 'Love', color: 'text-accent' },
  [Emoji.HAHA]: { glyph: '😂', label: 'Haha', color: 'text-[#b7791f]' },
  [Emoji.SAD]: { glyph: '😢', label: 'Sad', color: 'text-[#b7791f]' },
  [Emoji.ANGRY]: { glyph: '😡', label: 'Angry', color: 'text-[#c2410c]' },
}

const emojiOrder = [Emoji.LIKE, Emoji.LOVE, Emoji.HAHA, Emoji.SAD, Emoji.ANGRY] as EmojiValue[]

function applyReaction(post: Post, userId: string, emoji: EmojiValue): Post {
  const mine = post.reactions.find((reaction) => reaction.createdBy === userId)
  let reactions = post.reactions
  if (!mine) reactions = [...reactions, { createdBy: userId, emoji }]
  else if (mine.emoji === emoji) reactions = reactions.filter((reaction) => reaction.createdBy !== userId)
  else reactions = reactions.map((reaction) => (reaction.createdBy === userId ? { ...reaction, emoji } : reaction))
  return { ...post, reactions }
}

export function PostCard({ post }: { post: Post }) {
  const me = useMe()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [showComments, setShowComments] = useState(false)
  const [picker, setPicker] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [menu, setMenu] = useState(false)
  const [viewer, setViewer] = useState<number | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const isMine = post.createdBy?._id === me._id
  const myReaction = post.reactions.find((reaction) => reaction.createdBy === me._id)
  const privacy = privacyOptions.find((option) => option.value === post.privacy) ?? privacyOptions[0]

  const summary = useMemo(() => {
    const counts = new Map<EmojiValue, number>()
    post.reactions.forEach((reaction) => counts.set(reaction.emoji, (counts.get(reaction.emoji) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([emoji]) => emoji)
  }, [post.reactions])

  const react = useMutation({
    mutationFn: (emoji: EmojiValue) => api.patch(`/post/${post._id}/react`, { emoji }),
    onMutate: async (emoji) => {
      await queryClient.cancelQueries({ queryKey: ['posts'] })
      queryClient.setQueriesData<InfiniteData<Paginated<Post>>>({ queryKey: ['posts'] }, (data) =>
        data
          ? {
              ...data,
              pages: data.pages.map((page) => ({
                ...page,
                docs: page.docs.map((item) => (item._id === post._id ? applyReaction(item, me._id, emoji) : item)),
              })),
            }
          : data,
      )
    },
    onError: (error) => {
      toast(errorMessage(error), 'error')
      void queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
  })

  const pick = (emoji: EmojiValue) => {
    setPicker(false)
    react.mutate(emoji)
  }

  const content = post.content ?? ''
  const long = content.length > 320
  const images = post.attachments ?? []

  return (
    <Card className="rise overflow-hidden">
      <header className="flex items-start gap-3 px-4 pt-4 sm:px-5">
        <Avatar user={post.createdBy} size={42} link />
        <div className="min-w-0 flex-1">
          <Link to={`/u/${post.createdBy?._id}`} className="font-semibold hover:underline">
            {fullName(post.createdBy)}
          </Link>
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <span>{timeAgo(post.createdAt)}</span>
            <span aria-hidden>·</span>
            <privacy.icon className="size-3.5" aria-label={privacy.label} />
          </p>
        </div>
        {isMine && (
          <div className="relative">
            <button
              onClick={() => setMenu((value) => !value)}
              className="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
              aria-label="Post options"
            >
              <MoreHorizontal className="size-5" />
            </button>
            {menu && (
              <div className="absolute right-0 top-9 z-20 w-40 rounded-xl border border-line bg-surface p-1 shadow-card" onMouseLeave={() => setMenu(false)}>
                <button
                  onClick={() => {
                    setMenu(false)
                    setEditing(true)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-sunken"
                >
                  <Pencil className="size-4" /> Edit post
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {content && (
        <div className="px-4 pt-3 sm:px-5">
          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
            {long && !expanded ? `${content.slice(0, 300).trimEnd()}…` : content}
          </p>
          {long && (
            <button onClick={() => setExpanded((value) => !value)} className="mt-1 text-sm font-medium text-muted hover:text-ink">
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>
      )}

      {images.length > 0 && (
        <div
          className={clsx(
            'mt-3 grid gap-0.5 bg-line',
            images.length === 1 && 'grid-cols-1',
            images.length === 2 && 'grid-cols-2',
            images.length === 3 && 'grid-cols-2 grid-rows-2',
          )}
        >
          {images.map((key, index) => (
            <button
              key={key}
              onClick={() => setViewer(index)}
              className={clsx('relative block overflow-hidden bg-sunken', images.length === 3 && index === 0 && 'row-span-2')}
            >
              <img
                src={assetUrl(key)}
                alt=""
                loading="lazy"
                className={clsx('size-full object-cover transition duration-300 hover:scale-[1.015]', images.length === 1 ? 'max-h-[560px]' : 'aspect-square')}
              />
            </button>
          ))}
        </div>
      )}

      {(post.reactions.length > 0 || showComments) && (
        <div className="flex items-center gap-2 px-4 pt-3 text-[13px] text-muted sm:px-5">
          {post.reactions.length > 0 && (
            <>
              <span className="flex -space-x-1">
                {summary.slice(0, 3).map((emoji) => (
                  <span key={emoji} className="grid size-5 place-items-center rounded-full bg-surface text-[12px] ring-2 ring-surface">
                    {reactionMeta[emoji].glyph}
                  </span>
                ))}
              </span>
              <span>
                {myReaction
                  ? post.reactions.length === 1
                    ? 'You'
                    : `You and ${post.reactions.length - 1} other${post.reactions.length > 2 ? 's' : ''}`
                  : post.reactions.length}
              </span>
            </>
          )}
        </div>
      )}

      <div className="mx-4 mt-3 flex items-center gap-1 border-t border-line py-1.5 sm:mx-5">
        <div
          className="relative flex-1"
          onMouseEnter={() => {
            clearTimeout(hideTimer.current)
            hideTimer.current = setTimeout(() => setPicker(true), 380)
          }}
          onMouseLeave={() => {
            clearTimeout(hideTimer.current)
            hideTimer.current = setTimeout(() => setPicker(false), 260)
          }}
        >
          {picker && (
            <div className="rise absolute -top-14 left-0 z-20 flex gap-0.5 rounded-full border border-line bg-surface p-1.5 shadow-card">
              {emojiOrder.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => pick(emoji)}
                  className={clsx(
                    'grid size-10 place-items-center rounded-full text-[22px] transition duration-150 hover:-translate-y-1 hover:scale-125',
                    myReaction?.emoji === emoji && 'bg-accent-soft',
                  )}
                  title={reactionMeta[emoji].label}
                  aria-label={reactionMeta[emoji].label}
                >
                  {reactionMeta[emoji].glyph}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => pick(myReaction ? myReaction.emoji : Emoji.LIKE)}
            onContextMenu={(event) => {
              event.preventDefault()
              setPicker(true)
            }}
            className={clsx(
              'flex h-9 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition hover:bg-sunken',
              myReaction ? reactionMeta[myReaction.emoji].color : 'text-muted',
            )}
          >
            <span className={clsx('text-base', !myReaction && 'grayscale')}>{reactionMeta[myReaction?.emoji ?? Emoji.LIKE].glyph}</span>
            {myReaction ? reactionMeta[myReaction.emoji].label : 'Like'}
          </button>
        </div>
        <button
          onClick={() => setShowComments((value) => !value)}
          className={clsx('flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition hover:bg-sunken', showComments ? 'text-ink' : 'text-muted')}
        >
          <MessageCircle className="size-[18px]" />
          Comment
        </button>
      </div>

      {showComments && <Comments postId={post._id} />}

      {editing && <EditPost post={post} onClose={() => setEditing(false)} />}

      {viewer !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" onClick={() => setViewer(null)}>
          <img src={assetUrl(images[viewer])} alt="" className="max-h-[88dvh] max-w-full rounded-lg object-contain" onClick={(event) => event.stopPropagation()} />
          <button className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close">
            <X className="size-5" />
          </button>
          {images.length > 1 && (
            <>
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  setViewer((viewer - 1 + images.length) % images.length)
                }}
                className="absolute left-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Previous"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  setViewer((viewer + 1) % images.length)
                }}
                className="absolute right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Next"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>
      )}
    </Card>
  )
}

function EditPost({ post, onClose }: { post: Post; onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [content, setContent] = useState(post.content ?? '')
  const [privacy, setPrivacy] = useState<PrivacyValue>(post.privacy)

  const save = useMutation({
    mutationFn: () => {
      const form = new FormData()
      if (content.trim() && content.trim() !== post.content) form.append('content', content.trim())
      if (privacy !== post.privacy) form.append('privacy', String(privacy))
      return api.patch(`/post/${post._id}`, form)
    },
    onSuccess: async () => {
      toast('Post updated')
      await queryClient.invalidateQueries({ queryKey: ['posts'] })
      onClose()
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  const changed = (content.trim() !== (post.content ?? '') && content.trim().length >= 5) || privacy !== post.privacy

  return (
    <Modal open onClose={onClose} title="Edit post">
      <div className="rounded-xl border border-line p-3">
        <Textarea rows={5} value={content} onChange={(event) => setContent(event.target.value)} autoFocus />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {privacyOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => setPrivacy(option.value)}
            className={clsx(
              'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition',
              privacy === option.value ? 'border-ink bg-ink text-paper' : 'border-line text-muted hover:text-ink',
            )}
          >
            <option.icon className="size-4" />
            {option.label}
          </button>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!changed} loading={save.isPending} onClick={() => save.mutate()}>
          Save changes
        </Button>
      </div>
    </Modal>
  )
}
