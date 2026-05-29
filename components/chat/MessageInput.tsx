'use client'

import { useRef, useCallback } from 'react'
import { useChatStore } from '@/lib/store'
import { Send, Square, Terminal } from 'lucide-react'
import ModelSelector from '@/components/ui/ModelSelector'

export default function MessageInput() {
  const {
    sendMessage,
    stopGeneration,
    isGenerating,
    setTerminalOpen,
    isTerminalOpen,
    selectedModel,
    availableModels,
  } = useChatStore()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasSelectedInstalledModel =
    selectedModel.length > 0 && availableModels.includes(selectedModel)

  const handleSubmit = useCallback(async () => {
    const text = textareaRef.current?.value.trim()
    if (!text || isGenerating || !hasSelectedInstalledModel) return
    textareaRef.current!.value = ''
    textareaRef.current!.style.height = 'auto'
    await sendMessage(text)
  }, [sendMessage, isGenerating, hasSelectedInstalledModel])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSubmit()
      }
    },
    [handleSubmit]
  )

  const handleInput = () => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'
  }

  return (
    <div className="border-t border-white/8 bg-[#212121] px-4 py-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-col gap-2.5 bg-[#2f2f2f] rounded-2xl px-4 pt-3.5 pb-2.5 border border-white/8 focus-within:border-white/18 transition-colors">
          <textarea
            ref={textareaRef}
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={
              hasSelectedInstalledModel
                ? `Message ${selectedModel.split(':')[0]}...`
                : 'No installed model available. Pull one in terminal (for example: ollama pull granite4.1:3b).'
            }
            disabled={isGenerating || !hasSelectedInstalledModel}
            rows={1}
            className="bg-transparent resize-none text-sm text-white/88 placeholder-white/25 outline-none w-full min-h-[24px] max-h-[200px] leading-6 disabled:opacity-40"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <ModelSelector />
              <button
                onClick={() => setTerminalOpen(!isTerminalOpen)}
                title="Toggle terminal (Ctrl+`)"
                className={`p-1.5 rounded-lg transition-colors ${
                  isTerminalOpen
                    ? 'bg-white/15 text-white/80'
                    : 'text-white/35 hover:text-white/65 hover:bg-white/8'
                }`}
              >
                <Terminal size={14} />
              </button>
            </div>
            <button
              onClick={isGenerating ? stopGeneration : handleSubmit}
              disabled={!isGenerating && !hasSelectedInstalledModel}
              className={`p-1.5 rounded-xl transition-colors disabled:opacity-30 ${
                isGenerating
                  ? 'bg-white/15 hover:bg-white/22 text-white'
                  : 'bg-white text-[#1a1a1a] hover:bg-white/90'
              }`}
            >
              {isGenerating ? <Square size={15} fill="currentColor" /> : <Send size={15} />}
            </button>
          </div>
        </div>
        <p className="text-center text-[11px] text-white/18 mt-2 select-none">
          Messages are stored locally | Powered by Ollama
        </p>
      </div>
    </div>
  )
}
