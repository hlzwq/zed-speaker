interface ScoreCardProps {
  score?: number
}

function getScoreTone(score?: number) {
  if (typeof score !== 'number') {
    return 'bg-slate-100 text-slate-500'
  }
  if (score >= 90) {
    return 'bg-emerald-100 text-emerald-700'
  }
  if (score >= 80) {
    return 'bg-blue-100 text-blue-700'
  }
  if (score >= 70) {
    return 'bg-amber-100 text-amber-700'
  }
  return 'bg-rose-100 text-rose-700'
}

function getScoreLabel(score?: number) {
  if (typeof score !== 'number') {
    return '等待结果'
  }
  if (score >= 90) {
    return '表现优秀'
  }
  if (score >= 80) {
    return '表现良好'
  }
  if (score >= 70) {
    return '基本达标'
  }
  return '仍需提升'
}

export function ScoreCard({ score }: ScoreCardProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm" data-role="score-result">
      <h2 className="mb-3 text-lg font-semibold text-gray-900">百分制分数</h2>
      <div className={`flex min-h-[180px] items-center justify-center rounded-3xl ${getScoreTone(score)}`}>
        <div className="text-center">
          <div className="text-6xl font-bold tracking-tight">{typeof score === 'number' ? score : '--'}</div>
          <div className="mt-2 text-sm font-medium">/ 100</div>
          <div className="mt-4 rounded-full bg-white/70 px-4 py-2 text-sm font-semibold">{getScoreLabel(score)}</div>
        </div>
      </div>
    </section>
  )
}
