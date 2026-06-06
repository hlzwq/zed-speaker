import { NextResponse } from 'next/server'

import { analyzePresentation } from '@/services/analysis.service'
import { getSession, markAnalyzing, markCompleted } from '@/services/session.service'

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

  const analyzingSession = markAnalyzing(sessionId)
  if (!analyzingSession) {
    return NextResponse.json({ error: '无法更新会话状态' }, { status: 500 })
  }

  const result = analyzePresentation(sessionId, analyzingSession.teamId, analyzingSession.transcript)
  markCompleted(sessionId, result)

  return NextResponse.json({
    sessionId,
    teamId: result.teamId,
    status: 'completed',
    score: result.score,
    comment: result.comment,
    broadcastText: result.broadcastText,
  })
}
