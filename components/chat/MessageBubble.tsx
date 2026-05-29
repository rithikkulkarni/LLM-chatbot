'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Copy, Check, Bot, User } from 'lucide-react'
import type { Message } from '@/lib/types'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white/60 hover:text-white/90 transition-colors"
      title="Copy code"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  )
}

export default function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  const assistantModelLabel = message.model?.trim() || 'unknown model'

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {isUser ? (
        <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 bg-white/15">
          <User size={14} className="text-white/70" />
        </div>
      ) : (
        <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
          <span className="max-w-[140px] truncate text-[11px] text-white/42">{assistantModelLabel}</span>
          <div className="w-7 h-7 rounded-full flex items-center justify-center bg-white/8">
            <Bot size={14} className="text-white/60" />
          </div>
        </div>
      )}

      <div className={`flex-1 min-w-0 flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        {isUser ? (
          <div className="bg-[#2f2f2f] rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white/88 max-w-[85%] leading-relaxed whitespace-pre-wrap">
            {message.content}
          </div>
        ) : (
          <div className="md-content w-full">
            {message.content === '' ? (
              <span className="inline-flex gap-1 text-white/40">
                <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
                <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
                <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
              </span>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children }) {
                    const match = /language-(\w+)/.exec(className || '')
                    const code = String(children).replace(/\n$/, '')
                    if (match) {
                      return (
                        <div className="relative group my-3 rounded-xl overflow-hidden border border-white/8">
                          <div className="flex items-center justify-between px-4 py-2 bg-white/4 border-b border-white/8">
                            <span className="text-xs text-white/40 font-mono">{match[1]}</span>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <CopyButton text={code} />
                            </div>
                          </div>
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{
                              margin: 0,
                              background: 'rgba(0,0,0,0.3)',
                              fontSize: '0.78rem',
                              borderRadius: 0,
                            }}
                          >
                            {code}
                          </SyntaxHighlighter>
                        </div>
                      )
                    }
                    return (
                      <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs font-mono text-white/85">
                        {children}
                      </code>
                    )
                  },
                  pre({ children }) {
                    return <>{children}</>
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
