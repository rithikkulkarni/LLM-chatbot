'use client'

import { useEffect } from 'react'
import { useChatStore } from '@/lib/store'
import MessageList from './MessageList'
import MessageInput from './MessageInput'
import WelcomeScreen from './WelcomeScreen'

export default function ChatArea() {
  const { activeConversationId, messages, loadMessages } = useChatStore()
  const currentMessages = activeConversationId ? (messages[activeConversationId] ?? []) : []

  useEffect(() => {
    if (activeConversationId && !messages[activeConversationId]) {
      loadMessages(activeConversationId)
    }
  }, [activeConversationId, messages, loadMessages])

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-[#212121]">
      <div className="flex-1 overflow-hidden">
        {currentMessages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          <MessageList messages={currentMessages} />
        )}
      </div>
      <MessageInput />
    </div>
  )
}
