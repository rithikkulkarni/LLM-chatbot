'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Conversation, Message } from './types'

interface ChatState {
  // Persisted settings
  ollamaUrl: string
  selectedModel: string
  isTerminalOpen: boolean
  terminalHeight: number

  // Runtime state
  conversations: Conversation[]
  messages: Record<string, Message[]>
  activeConversationId: string | null
  availableModels: string[]
  isGenerating: boolean
  abortController: AbortController | null

  // Settings actions
  setOllamaUrl: (url: string) => void
  setSelectedModel: (model: string) => void
  setTerminalOpen: (open: boolean) => void
  setTerminalHeight: (height: number) => void

  // Conversation actions
  loadConversations: () => Promise<void>
  loadMessages: (conversationId: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>
  setActiveConversation: (id: string | null) => void
  setAvailableModels: (models: string[]) => void

  // Chat actions
  sendMessage: (content: string) => Promise<void>
  stopGeneration: () => void
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      // Defaults
      ollamaUrl: 'http://localhost:11434',
      selectedModel: '',
      isTerminalOpen: false,
      terminalHeight: 300,
      conversations: [],
      messages: {},
      activeConversationId: null,
      availableModels: [],
      isGenerating: false,
      abortController: null,

      setOllamaUrl: (url) => set({ ollamaUrl: url }),
      setSelectedModel: (model) => set({ selectedModel: model }),
      setTerminalOpen: (open) => set({ isTerminalOpen: open }),
      setTerminalHeight: (height) => set({ terminalHeight: height }),
      setActiveConversation: (id) => set({ activeConversationId: id }),

      setAvailableModels: (models) => {
        const { selectedModel } = get()
        set({
          availableModels: models,
          selectedModel: !selectedModel && models.length > 0 ? models[0] : selectedModel,
        })
      },

      loadConversations: async () => {
        try {
          const res = await fetch('/api/conversations')
          if (!res.ok) return
          const convos: Conversation[] = await res.json()
          set({ conversations: convos })
        } catch {
          // Ollama or server not ready — fail silently
        }
      },

      loadMessages: async (conversationId) => {
        try {
          const res = await fetch(`/api/conversations/${conversationId}/messages`)
          if (!res.ok) return
          const msgs: Message[] = await res.json()
          set((state) => ({
            messages: { ...state.messages, [conversationId]: msgs },
          }))
        } catch {
          // fail silently
        }
      },

      deleteConversation: async (id) => {
        await fetch(`/api/conversations/${id}`, { method: 'DELETE' })
        set((state) => {
          const { [id]: _, ...rest } = state.messages
          return {
            conversations: state.conversations.filter((c) => c.id !== id),
            messages: rest,
            activeConversationId:
              state.activeConversationId === id ? null : state.activeConversationId,
          }
        })
      },

      sendMessage: async (content) => {
        const state = get()
        const { ollamaUrl, selectedModel } = state
        let conversationId = state.activeConversationId

        if (!selectedModel) return

        // Create conversation on first message
        if (!conversationId) {
          const title = content.length > 45 ? content.slice(0, 45) + '…' : content
          const id = crypto.randomUUID()
          const now = Date.now()
          const newConvo: Conversation = { id, title, model: selectedModel, created_at: now, updated_at: now }

          await fetch('/api/conversations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newConvo),
          })

          set((s) => ({
            conversations: [newConvo, ...s.conversations],
            activeConversationId: id,
            messages: { ...s.messages, [id]: [] },
          }))

          conversationId = id
        }

        const userMessage: Message = {
          id: crypto.randomUUID(),
          conversation_id: conversationId,
          role: 'user',
          content,
          created_at: Date.now(),
        }

        set((s) => ({
          messages: {
            ...s.messages,
            [conversationId!]: [...(s.messages[conversationId!] || []), userMessage],
          },
        }))

        await fetch(`/api/conversations/${conversationId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userMessage),
        })

        const assistantId = crypto.randomUUID()
        const placeholder: Message = {
          id: assistantId,
          conversation_id: conversationId,
          role: 'assistant',
          content: '',
          created_at: Date.now(),
        }

        set((s) => ({
          isGenerating: true,
          messages: {
            ...s.messages,
            [conversationId!]: [...(s.messages[conversationId!] || []), placeholder],
          },
        }))

        const controller = new AbortController()
        set({ abortController: controller })

        try {
          const history = get().messages[conversationId!] || []
          const ollamaMessages = history
            .filter((m) => m.id !== assistantId)
            .map((m) => ({ role: m.role, content: m.content }))

          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ollamaUrl, model: selectedModel, messages: ollamaMessages }),
            signal: controller.signal,
          })

          if (!res.ok) throw new Error(`HTTP ${res.status}`)

          const reader = res.body!.getReader()
          const decoder = new TextDecoder()
          let fullContent = ''
          let buf = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buf += decoder.decode(value, { stream: true })
            const lines = buf.split('\n')
            buf = lines.pop() ?? ''

            for (const line of lines) {
              if (!line.trim()) continue
              try {
                const data = JSON.parse(line)
                if (data.message?.content) {
                  fullContent += data.message.content
                  set((s) => {
                    const msgs = [...(s.messages[conversationId!] || [])]
                    const idx = msgs.findIndex((m) => m.id === assistantId)
                    if (idx >= 0) msgs[idx] = { ...msgs[idx], content: fullContent }
                    return { messages: { ...s.messages, [conversationId!]: msgs } }
                  })
                }
              } catch {
                // skip malformed JSON lines
              }
            }
          }

          const finalMsg: Message = { ...placeholder, content: fullContent }
          await fetch(`/api/conversations/${conversationId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(finalMsg),
          })

          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === conversationId ? { ...c, updated_at: Date.now() } : c
            ),
          }))
        } catch (err) {
          if (err instanceof Error && err.name !== 'AbortError') {
            console.error('Chat error:', err)
            set((s) => ({
              messages: {
                ...s.messages,
                [conversationId!]: (s.messages[conversationId!] || []).filter(
                  (m) => m.id !== assistantId
                ),
              },
            }))
          }
        } finally {
          set({ isGenerating: false, abortController: null })
        }
      },

      stopGeneration: () => {
        get().abortController?.abort()
        set({ isGenerating: false, abortController: null })
      },
    }),
    {
      name: 'chatbot-settings',
      partialize: (state) => ({
        ollamaUrl: state.ollamaUrl,
        selectedModel: state.selectedModel,
        isTerminalOpen: state.isTerminalOpen,
        terminalHeight: state.terminalHeight,
      }),
    }
  )
)
