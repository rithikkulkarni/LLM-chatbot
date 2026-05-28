import { NextResponse } from 'next/server'
import db from '@/lib/db'
import type { Conversation } from '@/lib/types'

export async function GET() {
  const convos = db
    .prepare('SELECT * FROM conversations ORDER BY updated_at DESC')
    .all() as Conversation[]
  return NextResponse.json(convos)
}

export async function POST(req: Request) {
  const convo = (await req.json()) as Conversation
  db.prepare(
    'INSERT INTO conversations (id, title, model, created_at, updated_at) VALUES (@id, @title, @model, @created_at, @updated_at)'
  ).run(convo)
  return NextResponse.json(convo, { status: 201 })
}
