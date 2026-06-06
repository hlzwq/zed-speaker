interface TranscriptPanelProps {
  transcript: string
}

export function TranscriptPanel({ transcript }: TranscriptPanelProps) {
  const lineCount = transcript ? transcript.split('.').filter(Boolean).length : 0

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" data-role="transcript-stream">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">实时英文转写</h2>
          <p className="mt-1 text-sm text-gray-500">用于确认系统已接收到现场英文讲述内容。</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{lineCount} 段内容</span>
      </div>
      <div className="min-h-[240px] rounded-2xl border border-gray-200 bg-gray-50 p-5 text-base leading-8 text-gray-700">
        {transcript || '开始展示后，这里会持续显示英文转写内容。'}
      </div>
    </section>
  )
}
