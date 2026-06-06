export function buildBroadcast(teamLabel: string, score: number, comment: string) {
  return `${teamLabel}得分 ${score} 分。点评如下：${comment}`
}
