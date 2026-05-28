'use client'

import { useRef, useCallback } from 'react'
import { useChatStore } from '@/lib/store'
import { X, Plus, Terminal } from 'lucide-react'

export default function TerminalPanel() {
  const { setTerminalOpen, terminalHeight, setTerminalHeight } = useChatStore()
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

  return (
    <div
      style={{ height: terminalHeight }}
      className="flex flex-col bg-[#1a1a1a] border-t border-white/10 flex-shrink-0"
    >
      {/* Drag handle */}
      <div
        onMouseDown={handleDragStart}
        className="h-1 cursor-row-resize flex-shrink-0 hover:bg-white/15 transition-colors select-none"
        title="Drag to resize"
      />

      {/* Tab bar */}
      <div className="flex items-center h-9 px-2 border-b border-white/8 flex-shrink-0 gap-1">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/8 text-xs text-white/65">
          <Terminal size={11} />
          <span>PowerShell</span>
        </div>
        <div className="flex-1" />
        <button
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

      {/* Terminal body — xterm.js mounts here in Phase 3 */}
      <div
        id="terminal-container"
        className="flex-1 p-3 font-mono text-sm overflow-hidden bg-[#141414]"
      >
        <p className="text-white/25 text-xs mb-3">
          Terminal integration (xterm.js + node-pty) coming in Phase 3.
        </p>
        <div className="flex items-center gap-2 text-green-400/70">
          <span className="text-white/40">PS C:\Users\rithi&gt;</span>
          <span className="w-[8px] h-[15px] bg-green-400/60 animate-pulse inline-block" />
        </div>
      </div>
    </div>
  )
}
