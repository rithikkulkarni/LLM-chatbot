'use client'

import { useChatStore } from '@/lib/store'
import { X } from 'lucide-react'
import { useState, useEffect } from 'react'

interface Props {
  open: boolean
  onClose: () => void
}

export default function SettingsModal({ open, onClose }: Props) {
  const { ollamaUrl, setOllamaUrl } = useChatStore()
  const [urlInput, setUrlInput] = useState(ollamaUrl)

  useEffect(() => {
    if (open) setUrlInput(ollamaUrl)
  }, [open, ollamaUrl])

  if (!open) return null

  const handleSave = () => {
    setOllamaUrl(urlInput.trim() || 'http://localhost:11434')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#2a2a2a] border border-white/10 rounded-2xl shadow-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Ollama URL</label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              placeholder="http://localhost:11434"
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white/90 placeholder-white/30 outline-none focus:border-white/30 transition-colors"
            />
            <p className="mt-1.5 text-xs text-white/30">Default: http://localhost:11434</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-sm bg-white text-[#212121] hover:bg-white/90 transition-colors font-medium"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
