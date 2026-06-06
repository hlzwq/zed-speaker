'use client'

interface BroadcastPanelProps {
  broadcastText?: string
  disabled?: boolean
  loading?: boolean
  autoBroadcast?: boolean
  onPlay: () => void
}

export function BroadcastPanel({ broadcastText, disabled, loading, autoBroadcast, onPlay }: BroadcastPanelProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" data-role="tts-output">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">中文播报</h2>
          <p className="mt-1 text-sm text-gray-500">适合现场主持直接播放的中文总结稿。</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {autoBroadcast ? '自动播报已开启' : '手动播报'}
        </span>
      </div>
      <div className="min-h-[140px] rounded-2xl border border-gray-200 bg-gray-50 p-5 text-base leading-8 text-gray-700">
        {broadcastText || '生成结果后，这里会显示适合现场播报的中文稿。'}
      </div>
      <button
        type="button"
        onClick={onPlay}
        disabled={disabled}
        className="mt-4 rounded-2xl bg-emerald-600 px-5 py-3 font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {loading ? '正在生成语音…' : '播放中文播报'}
      </button>
    </section>
  )
}
