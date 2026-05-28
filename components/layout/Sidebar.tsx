'use client'

import { useState } from 'react'
import { useChatStore } from '@/lib/store'
import { MessageSquarePlus, Trash2, Settings, Bot } from 'lucide-react'
import SettingsModal from '@/components/ui/SettingsModal'
import type { Conversation } from '@/lib/types'

function groupByDate(convos: Conversation[]): [string, Conversation[]][] {
  const now = new Date()
  const today = new Date(now); today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1)
  const lastWeek = new Date(today); lastWeek.setDate(lastWeek.getDate() - 7)

  const groups: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  }

  for (const c of convos) {
    const d = new Date(c.updated_at)
    if (d >= today) groups.Today.push(c)
    else if (d >= yesterday) groups.Yesterday.push(c)
    else if (d >= lastWeek) groups['Previous 7 Days'].push(c)
    else groups.Older.push(c)
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

export default function Sidebar() {
  const { conversations, activeConversationId, setActiveConversation, loadMessages, deleteConversation } =
    useChatStore()
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const handleSelect = async (id: string) => {
    setActiveConversation(id)
    const msgs = useChatStore.getState().messages[id]
    if (!msgs) await loadMessages(id)
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await deleteConversation(id)
  }

  return (
    <>
      <div className="w-64 flex-shrink-0 flex flex-col bg-[#171717] border-r border-white/8">
        {/* Logo + new chat */}
        <div className="p-3 border-b border-white/6">
          <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1">
            <Bot size={18} className="text-white/60" />
            <span className="text-sm font-semibold text-white/80">Ollama Chat</span>
          </div>
          <button
            onClick={() => setActiveConversation(null)}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-white/60 hover:bg-white/8 hover:text-white/85 transition-colors"
          >
            <MessageSquarePlus size={15} />
            <span>New chat</span>
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
          {groupByDate(conversations).map(([label, convos]) => (
            <div key={label}>
              <p className="px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/30 font-medium mb-1">
                {label}
              </p>
              <div className="space-y-0.5">
                {convos.map((convo) => (
                  <div
                    key={convo.id}
                    className={`relative group flex items-center px-2 py-2 rounded-lg cursor-pointer text-sm transition-colors ${
                      activeConversationId === convo.id
                        ? 'bg-white/10 text-white'
                        : 'text-white/60 hover:bg-white/6 hover:text-white/85'
                    }`}
                    onClick={() => handleSelect(convo.id)}
                    onMouseEnter={() => setHoveredId(convo.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <span className="flex-1 truncate pr-5 text-xs">{convo.title}</span>
                    {hoveredId === convo.id && (
                      <button
                        onClick={(e) => handleDelete(e, convo.id)}
                        className="absolute right-1.5 p-1 rounded hover:bg-white/10 text-white/35 hover:text-white/70 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {conversations.length === 0 && (
            <p className="text-center text-xs text-white/25 py-8 px-4 leading-relaxed">
              No conversations yet.{'\n'}Start chatting below.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-white/6">
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-white/55 hover:bg-white/8 hover:text-white/80 transition-colors"
          >
            <Settings size={15} />
            <span>Settings</span>
          </button>
        </div>
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}
