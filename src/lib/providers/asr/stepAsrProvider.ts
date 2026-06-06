const STEP_ASR_URL = 'https://api.stepfun.com/v1/audio/transcriptions'

export interface StepAsrParams {
  audioBuffer: ArrayBuffer
  filename?: string
  mimeType?: string
  language?: 'en' | 'zh' | 'auto'
}

export interface StepAsrResult {
  transcript: string
  provider: string
}

export async function stepAsrRecognize(params: StepAsrParams): Promise<StepAsrResult> {
  const apiKey = process.env.STEP_API_KEY
  if (!apiKey) {
    throw new Error('STEP_API_KEY 未配置')
  }

  const formData = new FormData()
  formData.append('model', 'stepaudio-2.5-asr')
  formData.append('language', params.language ?? 'en')

  const mimeType = params.mimeType ?? 'audio/wav'
  const filename = params.filename ?? 'recording.wav'
  const blob = new Blob([params.audioBuffer], { type: mimeType })
  formData.append('file', blob, filename)

  const response = await fetch(STEP_ASR_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '未知错误')
    throw new Error(`StepAudio ASR 请求失败 (${response.status}): ${errorText}`)
  }

  const data = await response.json()

  // 响应格式：{ "text": "..." } 或 { "result": "..." }
  const transcript = (data.text ?? data.result ?? data.transcript ?? '') as string

  return {
    transcript: transcript.trim(),
    provider: 'stepaudio-2.5-asr',
  }
}
