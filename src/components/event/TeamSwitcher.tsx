'use client'

import type { Team } from '@/types/team'

interface TeamSwitcherProps {
  teams: Team[]
  currentTeamId: string
  disabled?: boolean
  onSelect: (teamId: string) => void
}

const STATUS_LABELS: Record<Team['status'], string> = {
  pending: '待展示',
  recording: '展示中',
  completed: '已完成',
}

const STATUS_STYLES: Record<Team['status'], string> = {
  pending: 'bg-slate-100 text-slate-600',
  recording: 'bg-amber-100 text-amber-700',
  completed: 'bg-emerald-100 text-emerald-700',
}

export function TeamSwitcher({ teams, currentTeamId, disabled, onSelect }: TeamSwitcherProps) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm" data-role="team-selector">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">队伍列表</h2>
      <p className="mb-4 text-sm text-gray-500">当前活动共 4 支队伍，建议按顺序依次推进。</p>
      <div className="space-y-3">
        {teams.map((team) => {
          const active = team.id === currentTeamId
          return (
            <button
              key={team.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(team.id)}
              className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-sm'
                  : 'border-gray-200 bg-white text-gray-800 hover:border-blue-200 hover:bg-blue-50/40'
              } ${disabled ? 'cursor-not-allowed opacity-70' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-semibold">{team.name}</div>
                  <div className="mt-1 text-sm text-gray-500">第 {team.order} 队</div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[team.status]}`}>{STATUS_LABELS[team.status]}</span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
