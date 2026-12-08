import { Camera, Check, Clock, ImagePlus, MessageCircle, Pencil, UserPlus, Users } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Card, Input, Modal, Spinner } from '../components/ui'
import { useAuth, useMe } from '../context/auth'
import { useToast } from '../context/toast'
import { useFriendActions } from '../lib/actions'
import { api, assetUrl, errorMessage, unwrap } from '../lib/api'
import { fullName, handle } from '../lib/format'
import { useProfile } from '../lib/queries'
import type { User } from '../lib/types'
import { PostList } from './Feed'

export function Profile() {
  const { userId = '' } = useParams()
  const me = useMe()
  const isMe = userId === me._id
  return isMe ? <ProfileView user={me} isMe /> : <OtherProfile userId={userId} />
}

function OtherProfile({ userId }: { userId: string }) {
  const profile = useProfile(userId)
  if (profile.isLoading)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    )
  if (!profile.data) return <p className="py-20 text-center text-muted">This account could not be found.</p>
  return <ProfileView user={profile.data} />
}

function ProfileView({ user, isMe = false }: { user: User & { friendsCount?: number; isFriend?: boolean; friendRequest?: { _id: string; sentByMe: boolean } | null }; isMe?: boolean }) {
  const { setUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { send, accept, cancel } = useFriendActions()
  const [editing, setEditing] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const cover = assetUrl(user.coverImage?.[0])
  const friendsCount = user.friendsCount ?? user.friends?.length ?? 0

  const upload = useMutation({
    mutationFn: async ({ kind, files }: { kind: 'avatar' | 'cover'; files: File[] }) => {
      const form = new FormData()
      if (kind === 'avatar') form.append('attachment', files[0])
      else files.slice(0, 2).forEach((file) => form.append('attachments', file))
      return unwrap<User>(api.patch(kind === 'avatar' ? '/user/profile-image' : '/user/profile-cover-image', form))
    },
    onSuccess: async (updated) => {
      setUser(updated)
      toast('Photo updated')
      await queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  return (
    <div className="mx-auto max-w-[620px] px-3 py-4 sm:px-0 lg:py-6">
      <Card className="overflow-hidden">
        <div className="relative h-40 bg-sunken sm:h-52">
          {cover ? (
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <div className="size-full bg-[radial-gradient(circle_at_80%_20%,var(--accent-soft),transparent_45%),repeating-linear-gradient(135deg,var(--sunken)_0_14px,var(--paper)_14px_28px)]" />
          )}
          {isMe && (
            <>
              <input ref={coverInput} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files?.length && upload.mutate({ kind: 'cover', files: Array.from(e.target.files) })} />
              <button
                onClick={() => coverInput.current?.click()}
                className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-2 rounded-full bg-ink/70 px-3.5 text-sm font-medium text-paper backdrop-blur hover:bg-ink/85"
              >
                <ImagePlus className="size-4" /> Cover
              </button>
            </>
          )}
        </div>

        <div className="px-5 pb-5">
          <div className="-mt-12 flex items-end justify-between gap-3">
            <div className="relative">
              <Avatar user={user} size={104} ring />
              {isMe && (
                <>
                  <input ref={avatarInput} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload.mutate({ kind: 'avatar', files: [e.target.files[0]] })} />
                  <button
                    onClick={() => avatarInput.current?.click()}
                    className="absolute bottom-1 right-1 grid size-8 place-items-center rounded-full border-2 border-surface bg-ink text-paper hover:bg-ink/85"
                    aria-label="Change photo"
                  >
                    {upload.isPending ? <Spinner className="size-3.5 text-paper" /> : <Camera className="size-3.5" />}
                  </button>
                </>
              )}
            </div>
            <div className="flex gap-2 pb-1">
              {isMe ? (
                <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                  <Pencil className="size-3.5" /> Edit profile
                </Button>
              ) : (
                <>
                  {user.isFriend ? (
                    <Button variant="secondary" size="sm" disabled>
                      <Check className="size-3.5" /> Friends
                    </Button>
                  ) : user.friendRequest ? (
                    user.friendRequest.sentByMe ? (
                      <Button variant="secondary" size="sm" onClick={() => cancel.mutate(user.friendRequest!._id)} loading={cancel.isPending}>
                        <Clock className="size-3.5" /> Requested
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => accept.mutate(user.friendRequest!._id)} loading={accept.isPending}>
                        <Check className="size-3.5" /> Accept request
                      </Button>
                    )
                  ) : (
                    <Button size="sm" onClick={() => send.mutate(user._id)} loading={send.isPending}>
                      <UserPlus className="size-3.5" /> Add friend
                    </Button>
                  )}
                  {user.isFriend && (
                    <Button size="sm" onClick={() => navigate(`/messages?with=${user._id}`)}>
                      <MessageCircle className="size-3.5" /> Message
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight">{fullName(user)}</h1>
          <p className="text-sm text-muted">{handle(user)}</p>
          <div className="mt-4 flex gap-5 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <Users className="size-4" />
              <strong className="text-ink">{friendsCount}</strong> {friendsCount === 1 ? 'friend' : 'friends'}
            </span>
            {user.createdAt && <span className="text-muted">Joined {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>}
          </div>
        </div>
      </Card>

      <h2 className="mb-3 mt-7 px-1 font-display text-lg font-semibold">Posts</h2>
      <PostList userId={user._id} emptyTitle={isMe ? 'You have not posted yet' : 'No posts to show'} emptyBody={isMe ? 'Share something from the home page.' : 'Their posts will show up here when you can see them.'} />

      {isMe && editing && <EditProfile user={user} onClose={() => setEditing(false)} />}
    </div>
  )
}

function EditProfile({ user, onClose }: { user: User; onClose: () => void }) {
  const { setUser } = useAuth()
  const toast = useToast()
  const [firstName, setFirstName] = useState(user.firstName)
  const [lastName, setLastName] = useState(user.lastName)
  const [gender, setGender] = useState(String(user.gender ?? 0))
  const [dob, setDob] = useState(user.DOB?.slice(0, 10) ?? '')

  const save = useMutation({
    mutationFn: () =>
      unwrap<User>(
        api.patch('/user', {
          username: `${firstName.trim()} ${lastName.trim()}`,
          gender,
          ...(dob ? { DOB: dob } : {}),
        }),
      ),
    onSuccess: (updated) => {
      setUser(updated)
      toast('Profile saved')
      onClose()
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  })

  return (
    <Modal open onClose={onClose} title="Edit profile">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Gender</span>
            <select value={gender} onChange={(e) => setGender(e.target.value)} className="h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-ink">
              <option value="0">Male</option>
              <option value="1">Female</option>
            </select>
          </label>
          <Input label="Birthday" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button loading={save.isPending} disabled={firstName.trim().length < 2 || lastName.trim().length < 2} onClick={() => save.mutate()}>
          Save
        </Button>
      </div>
    </Modal>
  )
}
