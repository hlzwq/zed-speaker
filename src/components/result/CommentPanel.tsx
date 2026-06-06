interface CommentPanelProps {
  comment?: string
}

export function CommentPanel({ comment }: CommentPanelProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" data-role="comment-result">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gray-900">点评文字</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">现场展示摘要</span>
      </div>
      <div className="min-h-[180px] rounded-2xl border border-gray-200 bg-gray-50 p-5 text-base leading-8 text-gray-700">
        {comment || '结果生成后，这里会显示中文点评文字。'}
      </div>
    </section>
  )
}
