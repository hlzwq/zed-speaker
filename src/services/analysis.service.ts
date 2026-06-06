import { TEAM_LABELS } from '@/constants/teams'
import type { PresentationResult } from '@/types/result'

function clampScore(value: number) {
  return Math.max(0, Math.min(100, value))
}

function countMatches(source: string, keywords: string[]) {
  const lowerSource = source.toLowerCase()
  return keywords.reduce((total, keyword) => total + (lowerSource.includes(keyword) ? 1 : 0), 0)
}

function getHostStyleBroadcast(teamLabel: string, score: number, comment: string) {
  let levelSummary = '整体表现稳定。'

  if (score >= 90) {
    levelSummary = '整体表现非常出色。'
  } else if (score >= 84) {
    levelSummary = '整体表现良好。'
  } else if (score >= 78) {
    levelSummary = '整体表现较为完整。'
  }

  return `下面公布${teamLabel}的 AI 评分结果。${teamLabel}本次得分 ${score} 分。${levelSummary}${comment}`
}

export function analyzePresentation(sessionId: string, teamId: string, transcript: string): PresentationResult {
  const words = transcript.trim().split(/\s+/).filter(Boolean)
  const wordCount = words.length
  const designSignals = countMatches(transcript, ['design', 'idea', 'experience', 'workflow', 'philosophy'])
  const productSignals = countMatches(transcript, ['product', 'solution', 'platform', 'console', 'feedback'])
  const audienceSignals = countMatches(transcript, ['audience', 'judges', 'organizers', 'teams', 'students'])

  let score = 68
  score += Math.min(18, Math.floor(wordCount / 6))
  score += Math.min(6, productSignals * 2)
  score += Math.min(4, designSignals * 2)
  score += Math.min(4, audienceSignals * 2)

  const safeScore = clampScore(score)
  const teamLabel = TEAM_LABELS[teamId] ?? `第${teamId.replace('team_', '')}组`

  let comment = '该队伍完成了英文展示，产品方向已经表达出来，但内容展开和细节支撑还可以继续加强。'

  if (safeScore >= 90) {
    comment = '该队伍英文表达流畅，产品定位清晰，设计理念表达完整，整体逻辑有层次，现场呈现效果较强。'
  } else if (safeScore >= 84) {
    comment = '该队伍英文表达较清晰，产品介绍比较完整，设计理念能够被理解，但个别转场和细节展开还可以更紧凑。'
  } else if (safeScore >= 78) {
    comment = '该队伍完成了较完整的英文展示，产品核心价值已经讲明白，设计思路也有体现，但说服力和表达连贯性还有提升空间。'
  } else if (safeScore >= 72) {
    comment = '该队伍完成了基本清晰的英文展示，产品重点可以被理解，但设计理念展开和表达稳定性还需要进一步加强。'
  }

  const broadcastText = getHostStyleBroadcast(teamLabel, safeScore, comment)

  return {
    sessionId,
    teamId,
    score: safeScore,
    comment,
    broadcastText,
  }
}
