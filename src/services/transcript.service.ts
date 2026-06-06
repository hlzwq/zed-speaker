const MOCK_TRANSCRIPTS: Record<string, string[]> = {
  team_1: [
    'Our product helps students present their ideas more clearly during live events.',
    'We designed a simple console that shows instant feedback and makes judging easier.',
    'The key idea is to reduce pressure for presenters and give the audience a quick understanding of value.',
    'This design is practical because it supports both teams and event organizers in the same workflow.',
  ],
  team_2: [
    'Our product is a small platform for product demos in school activities and innovation contests.',
    'It combines speech recognition, instant scoring, and voice broadcast in one clear experience.',
    'The design goal is to save time for judges and help every team receive fair and consistent feedback.',
    'We also focus on clarity so that the score and comment can be understood immediately on screen.',
  ],
  team_3: [
    'We want to improve the way teams explain their ideas in English during live events.',
    'Our solution gives a score, a short comment, and a Chinese voice summary after each presentation.',
    'The design concept is simple execution with low friction, so the whole event can move quickly.',
    'This makes the product useful for hosts, judges, and student teams at the same time.',
  ],
  team_4: [
    'This product is designed for event organizers who need fast and clear feedback after each team speaks.',
    'It listens to English presentations, summarizes the content, and shows a visible score with comments.',
    'Our design philosophy is efficiency, consistency, and easy operation in a real activity setting.',
    'With this approach, the event can keep a steady rhythm without waiting for manual review.',
  ],
}

const chunkIndex = new Map<string, number>()

function getTeamIdFromSession(sessionId: string) {
  const matched = sessionId.match(/^(team_\d+)_/)
  return matched?.[1] ?? 'team_1'
}

export function nextTranscriptChunk(sessionId: string) {
  const teamId = getTeamIdFromSession(sessionId)
  const chunks = MOCK_TRANSCRIPTS[teamId] ?? MOCK_TRANSCRIPTS.team_1
  const currentIndex = chunkIndex.get(sessionId) ?? 0
  const chunk = chunks[currentIndex % chunks.length]
  chunkIndex.set(sessionId, currentIndex + 1)
  return chunk
}
