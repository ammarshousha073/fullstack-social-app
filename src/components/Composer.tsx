import clsx from 'clsx'
import { Globe2, ImagePlus, Lock, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage } from '../lib/api'
import { Privacy, type PrivacyValue } from '../lib/types'
import { Avatar, Button, Card, Textarea } from './ui'

export const privacyOptions = [
  { value: Privacy.PUBLIC, label: 'Everyone', icon: Globe2 },
  { value: Privacy.FRIENDS, label: 'Friends', icon: Users },
  { value: Privacy.ONLY_ME, label: 'Only me', icon: Lock },
] as const

const MAX_FILES = 3

export function Composer() {
  const me = useMe()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const [privacy, setPrivacy] = useState<PrivacyValue>(Privacy.PUBLIC)
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [focused, setFocused] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  useEffect(() => {
    const el = textarea.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [content])

  const trimmed = content.trim()
  const tooShort = trimmed.length > 0 && trimmed.length < 5 && files.length === 0
  const canPost = (trimmed.length >= 5 || files.length > 0) && !tooShort

  const create = useMutation({
    mutationFn: () => {
      const form = new FormData()
      if (trimmed) form.append('content', trimmed)
      form.append('privacy', String(privacy))
      files.forEach((file) => form.append('attachments', file))
      return api.post('/post', form)
    },
    onSuccess: async () => {
      setContent('')
      setFiles([])
      setFocused(false)
      toast('Posted')
      await queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  const current = privacyOptions.find((option) => option.value === privacy)!

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex gap-3">
        <Avatar user={me} size={42} />
        <div className="min-w-0 flex-1 pt-2">
          <Textarea
            ref={textarea}
            rows={1}
            value={content}
            onFocus={() => setFocused(true)}
            onChange={(event) => setContent(event.target.value)}
            placeholder={`What's new, ${me.firstName}?`}
            className="min-h-[28px] text-[17px]"
            maxLength={5000}
          />

          {previews.length > 0 && (
            <div className={clsx('mt-3 grid gap-2', previews.length === 1 ? 'grid-cols-1' : 'grid-cols-3')}>
              {previews.map((src, index) => (
                <div key={src} className="group relative overflow-hidden rounded-xl border border-line">
                  <img src={src} alt="" className={clsx('w-full object-cover', previews.length === 1 ? 'max-h-80' : 'aspect-square')} />
                  <button
                    onClick={() => setFiles((list) => list.filter((_, i) => i !== index))}
                    className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-ink/70 text-paper opacity-90 hover:opacity-100"
                    aria-label="Remove image"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tooShort && <p className="mt-2 text-xs text-muted">Write at least 5 characters, or add a photo.</p>}

          <div className={clsx('mt-3 flex items-center gap-1 border-t border-line pt-3', !focused && !trimmed && files.length === 0 && 'sm:border-transparent sm:pt-1')}>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              multiple
              hidden
              onChange={(event) => {
                const picked = Array.from(event.target.files ?? [])
                setFiles((list) => [...list, ...picked].slice(0, MAX_FILES))
                event.target.value = ''
              }}
            />
            <button
              onClick={() => fileInput.current?.click()}
              disabled={files.length >= MAX_FILES}
              className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-muted transition hover:bg-sunken hover:text-ink disabled:opacity-40"
            >
              <ImagePlus className="size-[18px] text-green" />
              <span className="hidden sm:inline">Photo</span>
            </button>

            <label className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-sm text-muted transition hover:bg-sunken hover:text-ink">
              <current.icon className="size-[17px]" />
              <span>{current.label}</span>
              <select
                value={privacy}
                onChange={(event) => setPrivacy(Number(event.target.value) as PrivacyValue)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Who can see this post"
              >
                {privacyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <Button className="ml-auto" size="sm" disabled={!canPost} loading={create.isPending} onClick={() => create.mutate()}>
              Post
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
