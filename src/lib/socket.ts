import { io, type Socket } from 'socket.io-client'
import { API_URL, tokens } from './api'

let socket: Socket | null = null
let socketToken = ''

// One socket instance for the whole session. Pages attach listeners to it,
// so it is reused (and reconnected in place when the token changes) instead
// of being replaced, which would silently drop those listeners.
export function connectSocket() {
  const token = tokens.access ?? ''
  if (socket) {
    if (token !== socketToken) {
      socketToken = token
      socket.auth = { authorization: token }
      socket.disconnect().connect()
    } else if (!socket.active) {
      socket.connect()
    }
    return socket
  }
  socketToken = token
  socket = io(API_URL, {
    auth: { authorization: token },
    transports: ['websocket', 'polling'],
  })
  return socket
}

export function getSocket() {
  return socket ?? connectSocket()
}

export function disconnectSocket() {
  socket?.disconnect()
  socket?.removeAllListeners()
  socket = null
  socketToken = ''
}
