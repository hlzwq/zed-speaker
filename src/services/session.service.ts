import type { PresentationResult } from '@/types/result'
import type { PresentationSession } from '@/types/session'

type SessionStore = {
  sessions: Map<string, PresentationSession>
  results: Map<string, PresentationResult>
}

const globalStore = globalThis as typeof globalThis & {
  __zedSpeakerStore__?: SessionStore
}

const store =
  globalStore.__zedSpeakerStore__ ??
  (globalStore.__zedSpeakerStore__ = {
    sessions: new Map<string, PresentationSession>(),
    results: new Map<string, PresentationResult>(),
  })

function createSessionId(teamId: string) {
  return `${teamId}_${Date.now()}`
}

export function startSession(teamId: string) {
  const session: PresentationSession = {
    id: createSessionId(teamId),
    teamId,
    status: 'recording',
    startedAt: new Date().toISOString(),
    transcript: '',
  }

  store.sessions.set(session.id, session)
  store.results.delete(session.id)
  return session
}

export function getSession(sessionId: string) {
  return store.sessions.get(sessionId)
}

export function appendTranscript(sessionId: string, chunk: string) {
  const session = store.sessions.get(sessionId)
  if (!session) {
    return null
  }

  session.transcript = session.transcript ? `${session.transcript} ${chunk}` : chunk
  store.sessions.set(sessionId, session)
  return session
}

export function setTranscript(sessionId: string, fullTranscript: string) {
  const session = store.sessions.get(sessionId)
  if (!session) {
    return null
  }

  session.transcript = fullTranscript
  store.sessions.set(sessionId, session)
  return session
}

export function markAnalyzing(sessionId: string) {
  const session = store.sessions.get(sessionId)
  if (!session) {
    return null
  }

  session.status = 'analyzing'
  session.endedAt = new Date().toISOString()
  store.sessions.set(sessionId, session)
  return session
}

export function markCompleted(sessionId: string, result: PresentationResult) {
  const session = store.sessions.get(sessionId)
  if (!session) {
    return null
  }

  session.status = 'completed'
  store.sessions.set(sessionId, session)
  store.results.set(sessionId, result)
  return { session, result }
}

export function getResult(sessionId: string) {
  return store.results.get(sessionId)
}

export function deleteSession(sessionId: string) {
  store.sessions.delete(sessionId)
  store.results.delete(sessionId)
}
