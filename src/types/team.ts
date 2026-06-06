export type TeamStatus = 'pending' | 'recording' | 'completed'

export interface Team {
  id: string
  order: number
  name: string
  status: TeamStatus
}
