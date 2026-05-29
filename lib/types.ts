export interface Message {
  id: string
  conversation_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: number
  model?: string | null
}

export interface Conversation {
  id: string
  title: string
  model: string
  created_at: number
  updated_at: number
}
