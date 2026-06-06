import { NextResponse } from 'next/server'

import { TEAMS } from '@/constants/teams'
import { startSession } from '@/services/session.service'

export async function POST(request: Request) {
  const body = await request.json()
  const teamId = body?.teamId as string | undefined

  if (!teamId || !TEAMS.some((team) => team.id === teamId)) {
    return NextResponse.json({ error: '无效的队伍编号' }, { status: 400 })
  }

  const session = startSession(teamId)

  return NextResponse.json({
    sessionId: session.id,
    teamId: session.teamId,
    status: session.status,
  })
}
