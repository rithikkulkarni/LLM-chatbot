import { createServer } from 'node:http'
import next from 'next'
import { Server } from 'socket.io'
import pty from 'node-pty'

const port = Number.parseInt(process.env.PORT || '3000', 10)
const hostname = process.env.HOSTNAME || '127.0.0.1'
const dev = process.argv.includes('--dev') || process.env.NODE_ENV !== 'production'

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

function shellConfig() {
  if (process.platform === 'win32') {
    return {
      command: 'powershell.exe',
      args: ['-NoLogo'],
      label: 'PowerShell',
    }
  }

  return {
    command: process.env.SHELL || '/bin/bash',
    args: ['-l'],
    label: 'Shell',
  }
}

function toDimension(value, fallback) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

app
  .prepare()
  .then(() => {
    const httpServer = createServer((req, res) => handle(req, res))

    const io = new Server(httpServer, {
      path: '/api/terminal/socket',
      cors: { origin: true, credentials: true },
    })

    io.on('connection', (socket) => {
      const terminals = new Map()

      const killTerminal = (terminalId) => {
        const term = terminals.get(terminalId)
        if (!term) return
        term.kill()
        terminals.delete(terminalId)
      }

      socket.on('terminal:create', (payload = {}) => {
        const terminalId = typeof payload.terminalId === 'string' ? payload.terminalId : ''
        if (!terminalId) return

        if (terminals.size >= 4 && !terminals.has(terminalId)) {
          socket.emit('terminal:error', {
            terminalId,
            message: 'Terminal limit reached for this browser session.',
          })
          return
        }

        killTerminal(terminalId)

        const cols = toDimension(payload.cols, 80)
        const rows = toDimension(payload.rows, 24)
        const shell = shellConfig()

        try {
          const term = pty.spawn(shell.command, shell.args, {
            name: 'xterm-256color',
            cols,
            rows,
            cwd: process.cwd(),
            env: process.env,
          })

          terminals.set(terminalId, term)
          socket.emit('terminal:ready', { terminalId, label: shell.label })

          term.onData((data) => {
            socket.emit('terminal:data', { terminalId, data })
          })

          term.onExit(({ exitCode, signal }) => {
            terminals.delete(terminalId)
            socket.emit('terminal:exit', { terminalId, exitCode, signal })
          })
        } catch {
          socket.emit('terminal:error', {
            terminalId,
            message: `Unable to start ${shell.label}.`,
          })
        }
      })

      socket.on('terminal:input', (payload = {}) => {
        const terminalId = typeof payload.terminalId === 'string' ? payload.terminalId : ''
        const data = typeof payload.data === 'string' ? payload.data : ''
        if (!terminalId || !data) return
        terminals.get(terminalId)?.write(data)
      })

      socket.on('terminal:resize', (payload = {}) => {
        const terminalId = typeof payload.terminalId === 'string' ? payload.terminalId : ''
        if (!terminalId) return

        const term = terminals.get(terminalId)
        if (!term) return

        const cols = toDimension(payload.cols, term.cols)
        const rows = toDimension(payload.rows, term.rows)
        term.resize(cols, rows)
      })

      socket.on('terminal:kill', (payload = {}) => {
        const terminalId = typeof payload.terminalId === 'string' ? payload.terminalId : ''
        if (!terminalId) return
        killTerminal(terminalId)
      })

      socket.on('disconnect', () => {
        for (const term of terminals.values()) term.kill()
        terminals.clear()
      })
    })

    httpServer.listen(port, hostname, () => {
      console.log(
        `> Server listening at http://${hostname}:${port} as ${
          dev ? 'development' : 'production'
        }`
      )
    })
  })
  .catch((error) => {
    console.error('Failed to start custom server:', error)
    process.exit(1)
  })
