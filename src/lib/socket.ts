import { io, type Socket } from 'socket.io-client'
import { API_URL, tokens } from './api'

let socket: Socket | null = null

export function connectSocket() {
  if (socket?.connected) return socket
  socket?.disconnect()
  socket = io(API_URL, {
    auth: { authorization: tokens.access ?? '' },
    transports: ['websocket', 'polling'],
  })
  return socket
}

export function getSocket() {
  return socket ?? connectSocket()
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}
