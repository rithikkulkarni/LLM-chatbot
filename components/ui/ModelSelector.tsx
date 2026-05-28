'use client'

import { useChatStore } from '@/lib/store'
import { ChevronDown } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

export default function ModelSelector() {
  const { availableModels, selectedModel, setSelectedModel } = useChatStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (availableModels.length === 0) {
    return <span className="text-xs text-white/25 px-1 select-none">No models found</span>
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-white/55 hover:text-white/80 hover:bg-white/10 transition-colors"
      >
        <span className="max-w-[160px] truncate">{selectedModel || 'Select model'}</span>
        <ChevronDown size={11} className="flex-shrink-0" />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-56 bg-[#252525] border border-white/10 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="max-h-64 overflow-y-auto">
            {availableModels.map((model) => (
              <button
                key={model}
                onClick={() => { setSelectedModel(model); setOpen(false) }}
                className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                  selectedModel === model
                    ? 'bg-white/10 text-white'
                    : 'text-white/65 hover:bg-white/5 hover:text-white'
                }`}
              >
                {model}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
