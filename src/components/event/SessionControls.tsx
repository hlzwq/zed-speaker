'use client'

interface SessionControlsProps {
  canStart: boolean
  canEnd: boolean
  canNext: boolean
  autoBroadcast: boolean
  onStart: () => void
  onEnd: () => void
  onNext: () => void
  onToggleAutoBroadcast: () => void
}

export function SessionControls({
  canStart,
  canEnd,
  canNext,
  autoBroadcast,
  onStart,
  onEnd,
  onNext,
  onToggleAutoBroadcast,
}: SessionControlsProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" data-role="session-control">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">会话控制</h2>
          <p className="mt-1 text-sm text-gray-500">按“开始 → 结束 → 播报 → 下一队”的顺序推进现场流程。</p>
        </div>
        <label className="flex items-center gap-3 rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-700">
          <input type="checkbox" checked={autoBroadcast} onChange={onToggleAutoBroadcast} className="h-4 w-4" />
          结果生成后自动播报
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          disabled={!canStart}
          onClick={onStart}
          className="rounded-2xl bg-blue-600 px-4 py-3 font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          开始当前队伍展示
        </button>
        <button
          type="button"
          disabled={!canEnd}
          onClick={onEnd}
          className="rounded-2xl bg-amber-500 px-4 py-3 font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          结束并生成结果
        </button>
        <button
          type="button"
          disabled={!canNext}
          onClick={onNext}
          className="rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          下一队
        </button>
      </div>
    </section>
  )
}
