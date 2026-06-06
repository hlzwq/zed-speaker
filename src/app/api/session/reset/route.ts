import { NextResponse } from 'next/server'

import { deleteSession, getSession } from '@/services/session.service'

export async function POST(request: Request) {
  const body = await request.json()
  const sessionId = body?.sessionId as string | undefined

  if (!sessionId) {
    return NextResponse.json({ error: '缺少 sessionId' }, { status: 400 })
  }

  const session = getSession(sessionId)
  if (!session) {
    return NextResponse.json({ error: '会话不存在' }, { status: 404 })
  }

  deleteSession(sessionId)

  return NextResponse.json({ success: true, sessionId })
}
