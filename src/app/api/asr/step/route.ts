import { NextResponse } from 'next/server'

import { stepAsrRecognize } from '@/lib/providers/asr/stepAsrProvider'

const MAX_AUDIO_SIZE = 25 * 1024 * 1024 // 25MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const audioFile = formData.get('audio') as File | null
    const language = (formData.get('language') as string) ?? 'en'

    if (!audioFile) {
      return NextResponse.json({ error: '缺少音频文件' }, { status: 400 })
    }

    if (audioFile.size > MAX_AUDIO_SIZE) {
      return NextResponse.json(
        { error: `音频文件过大，最大允许 ${MAX_AUDIO_SIZE / 1024 / 1024}MB` },
        { status: 400 },
      )
    }

    const arrayBuffer = await audioFile.arrayBuffer()

    const result = await stepAsrRecognize({
      audioBuffer: arrayBuffer,
      filename: audioFile.name || 'recording.wav',
      mimeType: audioFile.type || 'audio/wav',
      language: language as 'en' | 'zh' | 'auto',
    })

    return NextResponse.json({
      transcript: result.transcript,
      provider: result.provider,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ASR 识别失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
