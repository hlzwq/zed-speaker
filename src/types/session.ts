export type SessionStatus = 'idle' | 'recording' | 'analyzing' | 'completed' | 'broadcasting'

export interface PresentationSession {
  id: string
  teamId: string
  status: SessionStatus
  startedAt: string
  endedAt?: string
  transcript: string
}
