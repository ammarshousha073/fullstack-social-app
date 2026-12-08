export type Id = string

export interface User {
  _id: Id
  firstName: string
  lastName: string
  username?: string
  email: string
  image?: string
  coverImage?: string[]
  gender?: number
  phone?: string
  DOB?: string
  role?: number
  friends?: Id[]
  createdAt?: string
}

export interface FriendRequestRef {
  _id: Id
  sentByMe: boolean
}

export interface PersonResult extends User {
  isFriend: boolean
  friendRequest: FriendRequestRef | null
}

export interface PublicProfile extends PersonResult {
  friendsCount: number
}

export interface FriendRequest {
  _id: Id
  senderId: User
  receiverId: Id
  note?: string
  status: number
  createdAt: string
}

export const Privacy = { PUBLIC: 0, FRIENDS: 1, ONLY_ME: 2 } as const
export type PrivacyValue = (typeof Privacy)[keyof typeof Privacy]

export const Emoji = { LIKE: 0, LOVE: 1, HAHA: 2, SAD: 3, ANGRY: 4 } as const
export type EmojiValue = (typeof Emoji)[keyof typeof Emoji]

export interface Reaction {
  createdBy: Id
  emoji: EmojiValue
  createdAt?: string
}

export interface Post {
  _id: Id
  assetsId: string
  content?: string
  attachments: string[]
  privacy: PrivacyValue
  allowShare: boolean
  reactions: Reaction[]
  createdBy: User
  createdAt: string
  updatedAt: string
}

export interface Comment {
  _id: Id
  content?: string
  attachments: string[]
  postId: Id
  commentId?: Id
  createdBy: User
  createdAt: string
}

export interface Paginated<T> {
  count: number
  limit: number
  pages: number
  currentPage: number
  docs: T[]
}

export interface Message {
  _id?: Id
  content: string
  createdBy: Id | User
  createdAt?: string
}

export interface Chat {
  _id: Id
  participants: User[]
  messages: Message[]
  group?: string
  group_image?: string
  roomId?: string
  createdBy: Id
  updatedAt?: string
}
