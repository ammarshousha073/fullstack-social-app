import clsx from 'clsx'
import { Check, ChevronDown, Globe2, ImagePlus, Lock, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage } from '../lib/api'
import { Privacy, type PrivacyValue } from '../lib/types'
import { Avatar, Button, Card, IconButton, Menu, Textarea } from './ui'

export const privacyOptions = [
  { value: Privacy.PUBLIC, label: 'Everyone', icon: Globe2, hint: 'Anyone on orbit' },
  { value: Privacy.FRIENDS, label: 'Friends', icon: Users, hint: 'Only your friends' },
  { value: Privacy.ONLY_ME, label: 'Only me', icon: Lock, hint: 'Just for you' },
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
  const location = useLocation()
  const composeSignal = (location.state as { compose?: number } | null)?.compose

  useEffect(() => {
    if (!composeSignal) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
    textarea.current?.focus()
  }, [composeSignal])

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

  const active = focused || trimmed.length > 0 || files.length > 0

  return (
    <Card className={clsx('p-4 transition-[box-shadow,border-color] duration-200 sm:p-5', active && 'border-line-strong shadow-lift')}>
      <div className="flex gap-3.5">
        <Avatar user={me} size={44} />
        <div className="min-w-0 flex-1">
          <Textarea
            ref={textarea}
            rows={1}
            value={content}
            onFocus={() => setFocused(true)}
            onBlur={() => !trimmed && files.length === 0 && setFocused(false)}
            onChange={(event) => setContent(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && canPost && !create.isPending) create.mutate()
            }}
            placeholder={`What's on your mind, ${me.firstName}?`}
            aria-label="Write a post"
            className="min-h-[44px] py-2.5 text-[17px] leading-[1.5]"
            maxLength={5000}
          />

          {previews.length > 0 && (
            <div className={clsx('mt-3 grid gap-2', previews.length === 1 ? 'grid-cols-1' : 'grid-cols-3')}>
              {previews.map((src, index) => (
                <div key={src} className="rise group relative overflow-hidden rounded-2xl border border-line bg-sunken">
                  <img src={src} alt="" className={clsx('w-full object-cover', previews.length === 1 ? 'max-h-96' : 'aspect-square')} />
                  <button
                    onClick={() => setFiles((list) => list.filter((_, i) => i !== index))}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/75"
                    aria-label="Remove image"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tooShort && <p className="mt-2 text-xs text-muted">Write at least 5 characters, or add a photo.</p>}

          <div className="mt-3 flex items-center gap-1 border-t border-line pt-3">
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
            <IconButton label={files.length >= MAX_FILES ? 'Up to 3 photos' : 'Add photos'} onClick={() => fileInput.current?.click()} disabled={files.length >= MAX_FILES} className="-ml-1.5 text-green hover:text-green">
              <ImagePlus className="size-[20px]" />
            </IconButton>

            <Menu
              align="left"
              className="w-[240px]"
              trigger={({ toggle, open }) => (
                <button
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  className={clsx(
                    'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition',
                    open ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink',
                  )}
                >
                  <current.icon className="size-4" />
                  {current.label}
                  <ChevronDown className="size-3.5 opacity-70" />
                </button>
              )}
            >
              {(close) => (
                <>
                  <p className="px-3 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-[0.08em] text-faint">Who can see this</p>
                  {privacyOptions.map((option) => (
                    <button
                      key={option.value}
                      role="menuitemradio"
                      aria-checked={privacy === option.value}
                      onClick={() => {
                        setPrivacy(option.value)
                        close()
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-hover"
                    >
                      <span className="grid size-9 place-items-center rounded-full bg-sunken text-ink">
                        <option.icon className="size-4" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">{option.label}</span>
                        <span className="block text-xs text-muted">{option.hint}</span>
                      </span>
                      {privacy === option.value && <Check className="size-4 text-accent" />}
                    </button>
                  ))}
                </>
              )}
            </Menu>

            <div className="ml-auto flex items-center gap-3">
              {trimmed.length > 4000 && <span className="text-xs tabular-nums text-muted">{5000 - trimmed.length}</span>}
              <Button variant="accent" size="sm" className="h-9 px-5" disabled={!canPost} loading={create.isPending} onClick={() => create.mutate()}>
                Post
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
