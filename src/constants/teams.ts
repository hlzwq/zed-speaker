import type { Team } from '@/types/team'

export const TEAMS: Team[] = [
  { id: 'team_1', order: 1, name: '第一组', status: 'pending' },
  { id: 'team_2', order: 2, name: '第二组', status: 'pending' },
  { id: 'team_3', order: 3, name: '第三组', status: 'pending' },
  { id: 'team_4', order: 4, name: '第四组', status: 'pending' },
]

export const TEAM_LABELS: Record<string, string> = {
  team_1: '第一组',
  team_2: '第二组',
  team_3: '第三组',
  team_4: '第四组',
}
