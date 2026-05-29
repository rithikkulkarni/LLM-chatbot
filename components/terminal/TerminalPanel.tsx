'use client'

import { useRef, useCallback, useEffect, useState } from 'react'
import { useChatStore } from '@/lib/store'
import { getTerminalSocket } from '@/lib/terminal-socket'
import { Terminal as TerminalIcon, X, Plus } from 'lucide-react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'

interface TerminalDataPayload {
  terminalId: string
  data: string
}

interface TerminalExitPayload {
  terminalId: string
  exitCode?: number
}

interface TerminalErrorPayload {
  terminalId: string
  message: string
}

function createTerminalId() {
  return crypto.randomUUID()
}

export default function TerminalPanel() {
  const { setTerminalOpen, terminalHeight, setTerminalHeight } = useChatStore()
  const [terminalId, setTerminalId] = useState(createTerminalId)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const terminalRef = useRef<XTerm | null>(null)
  const fitAddonRef = useRef<FitAddon | null>(null)
  const dragRef = useRef<{ startY: number; startHeight: number } | null>(null)

  const handleDragStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      dragRef.current = { startY: e.clientY, startHeight: terminalHeight }

      const onMouseMove = (ev: MouseEvent) => {
        if (!dragRef.current) return
        const delta = dragRef.current.startY - ev.clientY
        setTerminalHeight(Math.max(80, Math.min(600, dragRef.current.startHeight + delta)))
      }

      const onMouseUp = () => {
        dragRef.current = null
        document.removeEventListener('mousemove', onMouseMove)
        document.removeEventListener('mouseup', onMouseUp)
      }

      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    },
    [terminalHeight, setTerminalHeight]
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const term = new XTerm({
      fontFamily: 'var(--font-geist-mono), Consolas, monospace',
      fontSize: 12,
      lineHeight: 1.25,
      cursorBlink: true,
      allowTransparency: true,
      theme: {
        background: '#141414',
        foreground: '#e5e7eb',
        cursor: '#4ade80',
        selectionBackground: '#ffffff33',
      },
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.open(container)

    const socket = getTerminalSocket()
    const localTerminalId = terminalId

    const fitAndResize = () => {
      fitAddon.fit()
      socket.emit('terminal:resize', { terminalId: localTerminalId, cols: term.cols, rows: term.rows })
    }

    const startTerminal = () => {
      fitAndResize()
      socket.emit('terminal:create', { terminalId: localTerminalId, cols: term.cols, rows: term.rows })
      term.focus()
    }

    const onTerminalData = (payload: TerminalDataPayload) => {
      if (payload.terminalId !== localTerminalId) return
      term.write(payload.data)
    }

    const onTerminalExit = (payload: TerminalExitPayload) => {
      if (payload.terminalId !== localTerminalId) return
      const code = typeof payload.exitCode === 'number' ? payload.exitCode : 'unknown'
      term.writeln(`\r\n[process exited: ${code}]`)
      term.writeln('[click + to start a new terminal]\r\n')
    }

    const onTerminalError = (payload: TerminalErrorPayload) => {
      if (payload.terminalId !== localTerminalId) return
      term.writeln(`\r\n[error] ${payload.message}\r\n`)
    }

    const onConnect = () => startTerminal()
    const onInput = term.onData((data) => {
      socket.emit('terminal:input', { terminalId: localTerminalId, data })
    })

    socket.on('connect', onConnect)
    socket.on('terminal:data', onTerminalData)
    socket.on('terminal:exit', onTerminalExit)
    socket.on('terminal:error', onTerminalError)

    if (socket.connected) startTerminal()

    const resizeObserver = new ResizeObserver(fitAndResize)
    resizeObserver.observe(container)
    window.addEventListener('resize', fitAndResize)

    terminalRef.current = term
    fitAddonRef.current = fitAddon

    return () => {
      window.removeEventListener('resize', fitAndResize)
      resizeObserver.disconnect()
      onInput.dispose()
      socket.off('connect', onConnect)
      socket.off('terminal:data', onTerminalData)
      socket.off('terminal:exit', onTerminalExit)
      socket.off('terminal:error', onTerminalError)
      socket.emit('terminal:kill', { terminalId: localTerminalId })
      term.dispose()

      if (terminalRef.current === term) terminalRef.current = null
      if (fitAddonRef.current === fitAddon) fitAddonRef.current = null
    }
  }, [terminalId])

  useEffect(() => {
    const term = terminalRef.current
    const fitAddon = fitAddonRef.current
    if (!term || !fitAddon) return

    fitAddon.fit()
    const socket = getTerminalSocket()
    socket.emit('terminal:resize', { terminalId, cols: term.cols, rows: term.rows })
  }, [terminalHeight, terminalId])

  const handleNewTerminal = useCallback(() => {
    setTerminalId(createTerminalId())
  }, [])

  return (
    <div
      style={{ height: terminalHeight }}
      className="flex flex-col bg-[#1a1a1a] border-t border-white/10 flex-shrink-0"
    >
      <div
        onMouseDown={handleDragStart}
        className="h-1 cursor-row-resize flex-shrink-0 hover:bg-white/15 transition-colors select-none"
        title="Drag to resize"
      />

      <div className="flex items-center h-9 px-2 border-b border-white/8 flex-shrink-0 gap-1">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/8 text-xs text-white/65">
          <TerminalIcon size={11} />
          <span>PowerShell</span>
        </div>
        <div className="flex-1" />
        <button
          onClick={handleNewTerminal}
          className="p-1 rounded hover:bg-white/8 text-white/35 hover:text-white/65 transition-colors"
          title="New terminal"
        >
          <Plus size={14} />
        </button>
        <button
          onClick={() => setTerminalOpen(false)}
          className="p-1 rounded hover:bg-white/8 text-white/35 hover:text-white/65 transition-colors"
          title="Close terminal"
        >
          <X size={14} />
        </button>
      </div>

      <div ref={containerRef} className="flex-1 p-2 overflow-hidden bg-[#141414]" />
    </div>
  )
}
