import { NextResponse } from 'next/server'

import { getSession, setTranscript } from '@/services/session.service'

export async function POST(request: Request) {
  const body = await request.json()
  const sessionId = body?.sessionId as string | undefined
  const transcript = body?.transcript as string | undefined

  if (!sessionId) {
    return NextResponse.json({ error: '缺少 sessionId' }, { status: 400 })
  }

  if (!transcript) {
    return NextResponse.json({ error: '缺少 transcript' }, { status: 400 })
  }

  const session = getSession(sessionId)
  if (!session) {
    return NextResponse.json({ error: '会话不存在' }, { status: 404 })
  }

  const updated = setTranscript(sessionId, transcript)
  return NextResponse.json({ sessionId, transcript: updated?.transcript ?? '' })
}
