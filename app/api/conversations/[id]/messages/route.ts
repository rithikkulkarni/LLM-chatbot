import { NextResponse } from 'next/server'
import db from '@/lib/db'
import type { Message } from '@/lib/types'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const msgs = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(id) as Message[]
  return NextResponse.json(msgs)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const msg = (await req.json()) as Message

  db.prepare(
    'INSERT OR REPLACE INTO messages (id, conversation_id, role, content, created_at, model) VALUES (@id, @conversation_id, @role, @content, @created_at, @model)'
  ).run(msg)

  db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(Date.now(), id)

  return NextResponse.json(msg, { status: 201 })
}
