import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { api, errorMessage } from './api'

export function useFriendActions() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { refresh } = useAuth()

  const settle = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['people'] }),
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] }),
      queryClient.invalidateQueries({ queryKey: ['friends'] }),
      queryClient.invalidateQueries({ queryKey: ['profile'] }),
      queryClient.invalidateQueries({ queryKey: ['posts'] }),
    ])
  }

  const onError = (error: unknown) => toast(errorMessage(error), 'error')

  const send = useMutation({
    mutationFn: (receiverId: string) => api.post('/user/send-friend-request', { receiverId }),
    onSuccess: () => toast('Friend request sent'),
    onError,
    onSettled: settle,
  })

  const accept = useMutation({
    mutationFn: (requestId: string) => api.patch(`/user/accept-friend-request/${requestId}`),
    onSuccess: async () => {
      toast('You are now friends')
      await refresh()
    },
    onError,
    onSettled: settle,
  })

  const cancel = useMutation({
    mutationFn: (requestId: string) => api.patch(`/user/cancel-friend-request/${requestId}`),
    onError,
    onSettled: settle,
  })

  return { send, accept, cancel }
}
