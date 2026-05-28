import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const ollamaUrl = searchParams.get('url') || 'http://localhost:11434'

  try {
    const res = await fetch(`${ollamaUrl}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`Ollama ${res.status}`)
    const data = await res.json()
    return NextResponse.json(data.models || [])
  } catch {
    return NextResponse.json([])
  }
}
