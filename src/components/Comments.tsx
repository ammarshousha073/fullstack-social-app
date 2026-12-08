import { SendHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage } from '../lib/api'
import { fullName, timeAgo } from '../lib/format'
import { keys, useComments, useReplies } from '../lib/queries'
import type { Comment } from '../lib/types'
import { Avatar, Spinner } from './ui'

function CommentInput({ placeholder, onSubmit, pending, autoFocus }: { placeholder: string; onSubmit: (text: string) => Promise<unknown>; pending: boolean; autoFocus?: boolean }) {
  const me = useMe()
  const [text, setText] = useState('')
  const trimmed = text.trim()
  const valid = trimmed.length >= 5

  const submit = async () => {
    if (!valid || pending) return
    await onSubmit(trimmed)
    setText('')
  }

  return (
    <div className="flex items-start gap-2.5">
      <Avatar user={me} size={32} />
      <div className="flex-1">
        <div className="flex items-center rounded-2xl border border-line bg-paper pr-1.5 focus-within:border-ink/40">
          <input
            value={text}
            autoFocus={autoFocus}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && submit()}
            placeholder={placeholder}
            className="h-10 flex-1 bg-transparent px-3.5 text-sm outline-none placeholder:text-faint"
          />
          <button
            onClick={submit}
            disabled={!valid || pending}
            className="grid size-8 place-items-center rounded-full text-accent transition enabled:hover:bg-accent-soft disabled:text-faint"
            aria-label="Send"
          >
            {pending ? <Spinner className="size-4" /> : <SendHorizontal className="size-4" />}
          </button>
        </div>
        {trimmed.length > 0 && !valid && <p className="mt-1 pl-3 text-xs text-muted">At least 5 characters</p>}
      </div>
    </div>
  )
}

function CommentItem({ comment, postId, isReply }: { comment: Comment; postId: string; isReply?: boolean }) {
  const [open, setOpen] = useState(false)
  const toast = useToast()
  const queryClient = useQueryClient()
  const replies = useReplies(postId, comment._id, open && !isReply)

  const reply = useMutation({
    mutationFn: (content: string) => {
      const form = new FormData()
      form.append('content', content)
      return api.post(`/post/${postId}/comment/${comment._id}/reply`, form)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.replies(comment._id) }),
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  return (
    <li className="flex gap-2.5">
      <Avatar user={comment.createdBy} size={isReply ? 28 : 32} link />
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl bg-sunken px-3.5 py-2">
          <Link to={`/u/${comment.createdBy?._id}`} className="text-[13px] font-semibold hover:underline">
            {fullName(comment.createdBy)}
          </Link>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{comment.content}</p>
        </div>
        <div className="mt-1 flex items-center gap-3 pl-3 text-xs text-muted">
          <span>{timeAgo(comment.createdAt)}</span>
          {!isReply && (
            <button onClick={() => setOpen((value) => !value)} className="font-semibold hover:text-ink">
              {open ? 'Hide replies' : 'Reply'}
            </button>
          )}
        </div>
        {open && !isReply && (
          <div className="mt-3 space-y-3">
            {replies.isLoading ? (
              <Spinner className="size-4" />
            ) : (
              <ul className="space-y-3">
                {replies.data?.docs.map((item) => (
                  <CommentItem key={item._id} comment={item} postId={postId} isReply />
                ))}
              </ul>
            )}
            <CommentInput placeholder={`Reply to ${comment.createdBy?.firstName ?? 'comment'}…`} onSubmit={(text) => reply.mutateAsync(text)} pending={reply.isPending} autoFocus />
          </div>
        )}
      </div>
    </li>
  )
}

export function Comments({ postId }: { postId: string }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const comments = useComments(postId, true)

  const create = useMutation({
    mutationFn: (content: string) => {
      const form = new FormData()
      form.append('content', content)
      return api.post(`/post/${postId}/comment`, form)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.comments(postId) }),
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  return (
    <div className="space-y-4 border-t border-line bg-surface px-4 py-4 sm:px-5">
      <CommentInput placeholder="Write a comment…" onSubmit={(text) => create.mutateAsync(text)} pending={create.isPending} />
      {comments.isLoading ? (
        <div className="flex justify-center py-2">
          <Spinner />
        </div>
      ) : comments.data?.docs.length ? (
        <ul className="space-y-4">
          {comments.data.docs.map((comment) => (
            <CommentItem key={comment._id} comment={comment} postId={postId} />
          ))}
        </ul>
      ) : (
        <p className="text-center text-sm text-muted">No comments yet. Start the conversation.</p>
      )}
    </div>
  )
}
