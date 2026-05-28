'use client'

import { useEffect } from 'react'
import { useChatStore } from '@/lib/store'
import Sidebar from './Sidebar'
import ChatArea from '@/components/chat/ChatArea'
import TerminalPanel from '@/components/terminal/TerminalPanel'

export default function ChatLayout() {
  const { loadConversations, setAvailableModels, ollamaUrl, isTerminalOpen } = useChatStore()

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    let cancelled = false
    async function fetchModels() {
      try {
        const res = await fetch(`/api/models?url=${encodeURIComponent(ollamaUrl)}`)
        if (!cancelled) {
          const models = await res.json()
          setAvailableModels(models.map((m: { name: string }) => m.name))
        }
      } catch {
        // Ollama not running — ignore
      }
    }
    fetchModels()
    return () => { cancelled = true }
  }, [ollamaUrl, setAvailableModels])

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
