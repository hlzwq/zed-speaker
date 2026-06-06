import { NextResponse } from 'next/server'

import { appendTranscript, getSession } from '@/services/session.service'
import { nextTranscriptChunk } from '@/services/transcript.service'

export async function POST(request: Request) {
  const body = await request.json()
  const sessionId = body?.sessionId as string | undefined

  if (!sessionId) {
    return NextResponse.json({ error: '缺少 sessionId' }, { status: 400 })
  }

  const existingSession = getSession(sessionId)
  if (!existingSession) {
    return NextResponse.json({ error: '会话不存在' }, { status: 404 })
  }

  const transcriptChunk = nextTranscriptChunk(sessionId)
  const updatedSession = appendTranscript(sessionId, transcriptChunk)

  return NextResponse.json({
    sessionId,
    transcriptChunk,
    transcript: updatedSession?.transcript ?? transcriptChunk,
  })
}
