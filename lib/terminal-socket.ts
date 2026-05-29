'use client'

import { io, type Socket } from 'socket.io-client'

let terminalSocket: Socket | null = null

export function getTerminalSocket() {
  if (!terminalSocket) {
    terminalSocket = io({
      path: '/api/terminal/socket',
      transports: ['websocket'],
      reconnection: true,
    })
  }

  return terminalSocket
}
