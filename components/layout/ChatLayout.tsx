'use client'

import { useEffect } from 'react'
import { useChatStore } from '@/lib/store'
import Sidebar from './Sidebar'
import ChatArea from '@/components/chat/ChatArea'
import TerminalPanel from '@/components/terminal/TerminalPanel'

export default function ChatLayout() {
  const { loadConversations, setAvailableModels, ollamaUrl, isTerminalOpen, setTerminalOpen } =
    useChatStore()

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    let cancelled = false
    let inFlight = false

    async function fetchModels() {
      if (inFlight) return
      inFlight = true

      try {
        const res = await fetch(`/api/models?url=${encodeURIComponent(ollamaUrl)}`)
        if (!cancelled) {
          const models = await res.json()
          setAvailableModels(models.map((m: { name: string }) => m.name))
        }
      } catch {
        // Ollama not running - ignore
      } finally {
        inFlight = false
      }
    }

    void fetchModels()
    const intervalId = window.setInterval(fetchModels, 4000)
    const onFocus = () => {
      void fetchModels()
    }
    window.addEventListener('focus', onFocus)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.removeEventListener('focus', onFocus)
    }
  }, [ollamaUrl, setAvailableModels])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.code !== 'Backquote') return
      event.preventDefault()
      setTerminalOpen(!useChatStore.getState().isTerminalOpen)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setTerminalOpen])

  return (
    <div className="flex h-screen overflow-hidden bg-[#212121]">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <ChatArea />
        {isTerminalOpen && <TerminalPanel />}
      </div>
    </div>
  )
}
