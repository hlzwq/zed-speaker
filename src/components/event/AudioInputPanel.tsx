'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type RecordingState = 'idle' | 'requesting' | 'recording' | 'stopping' | 'converting'

interface AudioInputPanelProps {
  disabled?: boolean
  onRecordingComplete?: (audioBlob: Blob) => void
  onError?: (error: string) => void
}

/** 将任意音频 Blob 转换为 16kHz 单声道 WAV Blob */
async function convertToWav(audioBlob: Blob): Promise<Blob> {
  const audioContext = new AudioContext({ sampleRate: 16000 })
  const arrayBuffer = await audioBlob.arrayBuffer()
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)

  // 重采样到 16kHz 单声道
  const targetSampleRate = 16000
  const numChannels = 1
  const length = Math.ceil(audioBuffer.duration * targetSampleRate)
  const offlineContext = new OfflineAudioContext(numChannels, length, targetSampleRate)
  const source = offlineContext.createBufferSource()
  source.buffer = audioBuffer
  source.connect(offlineContext.destination)
  source.start()

  const rendered = await offlineContext.startRendering()
  const pcmData = rendered.getChannelData(0)

  // 编码为 WAV
  const wavBuffer = encodeWav(pcmData, targetSampleRate, numChannels)
  return new Blob([wavBuffer], { type: 'audio/wav' })
}

function encodeWav(samples: Float32Array, sampleRate: number, numChannels: number): ArrayBuffer {
  const bytesPerSample = 2 // 16-bit
  const blockAlign = numChannels * bytesPerSample
  const dataLength = samples.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataLength)
  const view = new DataView(buffer)

  // RIFF header
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataLength, true)
  writeString(view, 8, 'WAVE')

  // fmt chunk
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // chunk size
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)

  // data chunk
  writeString(view, 36, 'data')
  view.setUint32(40, dataLength, true)

  // PCM samples
  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
    offset += 2
  }

  return buffer
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i))
  }
}

export function AudioInputPanel({ disabled, onRecordingComplete, onError }: AudioInputPanelProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('')
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const enumerateDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const audioInputs = devices.filter((device) => device.kind === 'audioinput')
      setAudioDevices(audioInputs)
      if (audioInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(audioInputs[0].deviceId)
      }
    } catch {
      onError?.('无法获取音频设备列表')
    }
  }, [onError, selectedDeviceId])

  useEffect(() => {
    enumerateDevices()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [enumerateDevices])

  const startRecording = async () => {
    try {
      setRecordingState('requesting')
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: selectedDeviceId ? { exact: selectedDeviceId } : undefined,
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })

      streamRef.current = stream
      chunksRef.current = []

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4'

      const mediaRecorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const rawBlob = new Blob(chunksRef.current, { type: mimeType })
        chunksRef.current = []
        if (timerRef.current) clearInterval(timerRef.current)
        setRecordingTime(0)

        try {
          setRecordingState('converting')
          const wavBlob = await convertToWav(rawBlob)
          setRecordingState('idle')
          onRecordingComplete?.(wavBlob)
        } catch {
          setRecordingState('idle')
          onError?.('音频格式转换失败')
        }
      }

      mediaRecorder.onerror = () => {
        setRecordingState('idle')
        onError?.('录音出错')
        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start(500)
      setRecordingState('recording')
      setRecordingTime(0)
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)
    } catch (error) {
      setRecordingState('idle')
      const message = error instanceof Error ? error.message : '无法启动录音'
      onError?.(message)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      setRecordingState('stopping')
      mediaRecorderRef.current.stop()
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const isRecording = recordingState === 'recording'
  const isBusy = recordingState !== 'idle'

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">音频输入</h2>
          <p className="mt-1 text-sm text-gray-500">选择麦克风设备，录制英文演讲后自动转写</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedDeviceId}
            onChange={(event) => setSelectedDeviceId(event.target.value)}
            disabled={isBusy || disabled}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400 disabled:opacity-50"
          >
            {audioDevices.length === 0 && <option value="">未检测到麦克风</option>}
            {audioDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `麦克风 ${device.deviceId.slice(0, 8)}`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={disabled || (isBusy && !isRecording)}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-sky-600 hover:bg-sky-700 disabled:opacity-50'
            }`}
          >
            {isRecording ? (
              <>
                <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
                停止录音 {formatTime(recordingTime)}
              </>
            ) : recordingState === 'requesting' ? (
              '请求权限中…'
            ) : recordingState === 'stopping' ? (
              '处理中…'
            ) : recordingState === 'converting' ? (
              '格式转换中…'
            ) : (
              '开始录音'
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
