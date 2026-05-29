import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const { ollamaUrl, model, messages } = await req.json()

  try {
    const res = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: true }),
      signal: req.signal,
    })

    if (!res.ok) {
      let details = ''
      try {
        const errorPayload = await res.json()
        details =
          typeof errorPayload?.error === 'string'
            ? errorPayload.error
            : JSON.stringify(errorPayload)
      } catch {
        // ignore parse failures and fall back to status text
      }

      const statusText = details || res.statusText || 'Unknown Ollama error'
      return NextResponse.json(
        { error: `Ollama error ${res.status}: ${statusText}` },
        { status: 502 }
      )
    }

    return new Response(res.body, {
      headers: { 'Content-Type': 'application/x-ndjson' },
    })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return new Response(null, { status: 499 })
    }
    return NextResponse.json({ error: 'Failed to reach Ollama' }, { status: 502 })
  }
}
