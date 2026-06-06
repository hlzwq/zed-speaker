const STEP_TTS_URL = 'https://api.stepfun.com/v1/audio/speech'

export interface StepTtsOptions {
  /** 音色名称，默认 cixingnansheng（磁性男声） */
  voice?: string
  /** 全局语境指令，控制整段播报的语气基调 */
  instruction?: string
}

export interface StepTtsResult {
  /** MP3 音频二进制数据 */
  audioBuffer: ArrayBuffer
  /** 内容类型 */
  contentType: string
}

const DEFAULT_VOICE = 'zhengpaiqingnian'
const DEFAULT_INSTRUCTION = '语气热情专业，语速适中，适合活动现场播报'

/**
 * 调用 StepAudio 2.5 TTS 合成语音
 * API 文档：https://platform.stepfun.com/docs/zh/guides/models/stepaudio-2.5-tts
 */
export async function stepTtsSynthesize(
  text: string,
  options?: StepTtsOptions,
): Promise<StepTtsResult> {
  const apiKey = process.env.STEP_API_KEY
  if (!apiKey) {
    throw new Error('STEP_API_KEY 未配置')
  }

  if (!text.trim()) {
    throw new Error('合成文本不能为空')
  }

  const voice = options?.voice ?? DEFAULT_VOICE
  const instruction = options?.instruction ?? DEFAULT_INSTRUCTION

  const response = await fetch(STEP_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'stepaudio-2.5-tts',
      voice,
      input: text,
      instruction,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '未知错误')
    throw new Error(`StepAudio TTS 请求失败 (${response.status}): ${errorText}`)
  }

  const audioBuffer = await response.arrayBuffer()
  const contentType = response.headers.get('content-type') ?? 'audio/mpeg'

  return { audioBuffer, contentType }
}
