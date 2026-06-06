import { stepTtsSynthesize } from '@/lib/providers/tts/stepTtsProvider'

export async function POST(request: Request) {
  const body = await request.json()
  const text = body?.text as string | undefined
  const voice = body?.voice as string | undefined
  const instruction = body?.instruction as string | undefined

  if (!text) {
    return new Response(JSON.stringify({ error: '缺少播报文本' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const result = await stepTtsSynthesize(text, { voice, instruction })

    return new Response(result.audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': result.contentType,
        'Content-Length': String(result.audioBuffer.byteLength),
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '语音合成失败'
    console.error('[TTS] 合成失败:', message)
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
