'use client'

import { useChatStore } from '@/lib/store'

const EXAMPLE_PROMPTS = [
  'Explain this code and suggest improvements',
  'Write a Python script to rename files in a folder',
  'What are the best practices for REST API design?',
  'Help me debug a TypeScript type error',
]

export default function WelcomeScreen() {
  const { sendMessage, selectedModel } = useChatStore()

  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 px-4 select-none">
      <div className="text-center">
        <h1 className="text-[2rem] font-semibold text-white/90 tracking-tight mb-2">
          Ollama Chat
        </h1>
        <p className="text-white/35 text-sm">
          {selectedModel ? `Using ${selectedModel}` : 'Select a model to get started'}
        </p>
      </div>

      {selectedModel && (
        <div className="grid grid-cols-2 gap-2.5 w-full max-w-lg">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => sendMessage(prompt)}
              className="text-left p-3.5 rounded-xl border border-white/8 hover:border-white/18 hover:bg-white/4 text-xs text-white/50 hover:text-white/75 transition-all leading-relaxed"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
