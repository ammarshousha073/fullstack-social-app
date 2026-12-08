import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api, unwrap } from './api'
import type { Chat, Comment, FriendRequest, Paginated, PersonResult, Post, PublicProfile, User } from './types'

export const keys = {
  feed: (userId?: string) => ['posts', userId ?? 'all'] as const,
  comments: (postId: string) => ['comments', postId] as const,
  replies: (commentId: string) => ['replies', commentId] as const,
  requests: ['friend-requests'] as const,
  friends: ['friends'] as const,
  search: (term: string) => ['people', term] as const,
  profile: (userId: string) => ['profile', userId] as const,
  chats: ['chats'] as const,
}

const PAGE = 8

export function useFeed(userId?: string) {
  return useInfiniteQuery({
    queryKey: keys.feed(userId),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      unwrap<Paginated<Post>>(api.get('/post', { params: { page: pageParam, limit: PAGE, ...(userId ? { userId } : {}) } })),
    getNextPageParam: (last) => (last.currentPage < last.pages ? last.currentPage + 1 : undefined),
  })
}

export function useComments(postId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.comments(postId),
    enabled,
    queryFn: () => unwrap<Paginated<Comment>>(api.get(`/post/${postId}/comment`, { params: { page: 1, limit: 50 } })),
  })
}

export function useReplies(postId: string, commentId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.replies(commentId),
    enabled,
    queryFn: () =>
      unwrap<Paginated<Comment>>(api.get(`/post/${postId}/comment/${commentId}/reply`, { params: { page: 1, limit: 50 } })),
  })
}

export function useFriendRequests() {
  return useQuery({ queryKey: keys.requests, queryFn: () => unwrap<FriendRequest[]>(api.get('/user/friend-requests')) })
}

export function useFriends() {
  return useQuery({ queryKey: keys.friends, queryFn: () => unwrap<User[]>(api.get('/user/friends')) })
}

export function usePeople(term: string) {
  return useQuery({
    queryKey: keys.search(term),
    queryFn: () => unwrap<PersonResult[]>(api.get('/user/search', { params: term ? { search: term } : {} })),
    placeholderData: (previous) => previous,
  })
}

export function useProfile(userId: string) {
  return useQuery({ queryKey: keys.profile(userId), queryFn: () => unwrap<PublicProfile>(api.get(`/user/${userId}/profile`)) })
}

export function useChats() {
  return useQuery({ queryKey: keys.chats, queryFn: () => unwrap<Chat[]>(api.get('/chat')) })
}
