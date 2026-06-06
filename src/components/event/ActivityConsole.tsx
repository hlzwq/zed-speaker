'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { AudioInputPanel } from '@/components/event/AudioInputPanel'
import { BroadcastPanel } from '@/components/broadcast/BroadcastPanel'
import { SessionControls } from '@/components/event/SessionControls'
import { TeamSwitcher } from '@/components/event/TeamSwitcher'
import { CommentPanel } from '@/components/result/CommentPanel'
import { ScoreCard } from '@/components/result/ScoreCard'
import { TranscriptPanel } from '@/components/transcript/TranscriptPanel'
import { TEAMS } from '@/constants/teams'
import type { Team } from '@/types/team'

const BASE_TEAMS: Team[] = TEAMS.map((team) => ({ ...team }))

type ConsoleStatus = 'idle' | 'recording' | 'analyzing' | 'completed' | 'broadcasting'
type AsrMode = 'mock' | 'step'

export function ActivityConsole() {
  const [teams, setTeams] = useState<Team[]>(BASE_TEAMS)
  const [currentTeamId, setCurrentTeamId] = useState<string>(BASE_TEAMS[0].id)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [status, setStatus] = useState<ConsoleStatus>('idle')
  const [transcript, setTranscript] = useState('')
  const [score, setScore] = useState<number | undefined>(undefined)
  const [comment, setComment] = useState<string | undefined>(undefined)
  const [broadcastText, setBroadcastText] = useState<string | undefined>(undefined)
  const [autoBroadcast, setAutoBroadcast] = useState(false)
  const [showResultReveal, setShowResultReveal] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [asrMode, setAsrMode] = useState<AsrMode>('step')
  const [ttsLoading, setTtsLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const blobUrlRef = useRef<string | null>(null)

  const currentTeam = useMemo(
    () => teams.find((team) => team.id === currentTeamId) ?? teams[0],
    [teams, currentTeamId],
  )

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
        blobUrlRef.current = null
      }
    }
  }, [])

  const updateTeamStatus = (teamId: string, teamStatus: Team['status']) => {
    setTeams((previous) => previous.map((team) => (team.id === teamId ? { ...team, status: teamStatus } : team)))
  }

  const resetRoundState = () => {
    setSessionId(null)
    setTranscript('')
    setScore(undefined)
    setComment(undefined)
    setBroadcastText(undefined)
    setShowResultReveal(false)
    setError(null)
  }

  const startPollingTranscript = (activeSessionId: string) => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    intervalRef.current = setInterval(async () => {
      try {
        const response = await fetch('/api/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: activeSessionId }),
        })

        if (!response.ok) {
          throw new Error('实时转写获取失败')
        }

        const data = await response.json()
        setTranscript(data.transcript)
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : '实时转写获取失败')
      }
    }, 1500)
  }

  const initSession = async () => {
    try {
      resetRoundState()
      setStatus('recording')

      const response = await fetch('/api/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: currentTeamId }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error ?? '开始会话失败')
      }

      const data = await response.json()
      setSessionId(data.sessionId)
      updateTeamStatus(currentTeamId, 'recording')

      if (asrMode === 'mock') {
        startPollingTranscript(data.sessionId)
      }

      return data.sessionId as string
    } catch (requestError) {
      setStatus('idle')
      setError(requestError instanceof Error ? requestError.message : '开始会话失败')
      return null
    }
  }

  const handleStart = async () => {
    if (asrMode === 'mock') {
      await initSession()
    } else {
      // Real ASR mode: AudioInputPanel handles recording, we just init session
      const id = await initSession()
      if (id) {
        setTranscript('')
      }
    }
  }

  const handleMockEnd = async () => {
    if (!sessionId) return

    try {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }

      setStatus('analyzing')
      const response = await fetch('/api/session/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error ?? '生成结果失败')
      }

      const data = await response.json()
      setScore(data.score)
      setComment(data.comment)
      setBroadcastText(data.broadcastText)
      setShowResultReveal(false)
      requestAnimationFrame(() => setShowResultReveal(true))
      setStatus('completed')
      updateTeamStatus(currentTeamId, 'completed')

      if (autoBroadcast && data.broadcastText) {
        setTimeout(() => handlePlayBroadcast(data.broadcastText), 300)
      }
    } catch (requestError) {
      setStatus('idle')
      setError(requestError instanceof Error ? requestError.message : '生成结果失败')
    }
  }

  const handleAsrRecordingComplete = useCallback(
    async (audioBlob: Blob) => {
      // sessionId 守卫：重来后 sessionId 被清空，忽略迟到的录音回调
      if (!sessionId) {
        return
      }

      try {
        setStatus('analyzing')
        setTranscript('正在识别音频…')

        const formData = new FormData()
        formData.append('audio', audioBlob, 'recording.wav')
        formData.append('language', 'en')

        const asrResponse = await fetch('/api/asr/step', {
          method: 'POST',
          body: formData,
        })

        if (!asrResponse.ok) {
          const asrData = await asrResponse.json()
          throw new Error(asrData.error ?? 'ASR 识别失败')
        }

        const asrData = await asrResponse.json()
        const recognizedText = asrData.transcript as string

        if (!recognizedText) {
          throw new Error('ASR 未返回有效转写结果')
        }

        setTranscript(recognizedText)

        // 用识别结果更新 session
        await fetch('/api/session/asr-transcript', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, transcript: recognizedText }),
        }).catch(() => {
          // 非关键路径，失败不阻断
        })

        // 触发分析
        const endResponse = await fetch('/api/session/end', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })

        if (!endResponse.ok) {
          const endData = await endResponse.json()
          throw new Error(endData.error ?? '生成结果失败')
        }

        const endData = await endResponse.json()
        setScore(endData.score)
        setComment(endData.comment)
        setBroadcastText(endData.broadcastText)
        setShowResultReveal(false)
        requestAnimationFrame(() => setShowResultReveal(true))
        setStatus('completed')
        updateTeamStatus(currentTeamId, 'completed')

        if (autoBroadcast && endData.broadcastText) {
          setTimeout(() => handlePlayBroadcast(endData.broadcastText), 300)
        }
      } catch (requestError) {
        setStatus('idle')
        setError(requestError instanceof Error ? requestError.message : 'ASR 处理失败')
      }
    },
    [sessionId, currentTeamId, autoBroadcast],
  )

  const handlePlayBroadcast = async (text: string) => {
    if (!text) return

    // 清理上一次的音频资源
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }

    setError(null)
    setTtsLoading(true)

    try {
      // 第一段：中文播报
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: '语音合成失败' }))
        throw new Error(data.error ?? '语音合成失败')
      }

      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      blobUrlRef.current = blobUrl

      const audio = new Audio(blobUrl)
      audioRef.current = audio

      audio.onplay = () => {
        setStatus('broadcasting')
        setTtsLoading(false)
      }
      audio.onended = () => {
        // 中文播报结束，追加英文得分播报
        playEnglishScore()
      }
      audio.onerror = () => {
        setStatus('completed')
        setTtsLoading(false)
        setError('音频播放失败，请重试。')
      }

      await audio.play()
    } catch (requestError) {
      setTtsLoading(false)
      setStatus('completed')
      setError(requestError instanceof Error ? requestError.message : '语音合成失败')
    }
  }

  const playEnglishScore = async () => {
    if (typeof score !== 'number') {
      setStatus('completed')
      return
    }

    const englishText = `Team ${currentTeam.order} scores ${score} points.`

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: englishText,
          voice: 'vibrant-youth',
          instruction: 'Speak clearly and enthusiastically, suitable for a live event score announcement',
        }),
      })

      if (!response.ok) {
        // 英文播报失败不阻断，静默结束
        setStatus('completed')
        return
      }

      // 清理上一段中文音频资源
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
        blobUrlRef.current = null
      }

      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      blobUrlRef.current = blobUrl

      const audio = new Audio(blobUrl)
      audioRef.current = audio

      audio.onended = () => setStatus('completed')
      audio.onerror = () => setStatus('completed')

      await audio.play()
    } catch {
      // 英文播报失败不阻断，静默结束
      setStatus('completed')
    }
  }

  const handleEnd = async () => {
    if (asrMode === 'mock') {
      await handleMockEnd()
    }
    // real ASR 模式下，录音结束自动触发分析，此处不需额外操作
  }

  const handleRestart = () => {
    // 1. 停止 TTS 音频
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }

    // 2. 清除轮询
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    // 3. 保存旧 sessionId 用于通知服务端
    const oldSessionId = sessionId

    // 4. 重置全部轮次状态（包括 sessionId → null）
    resetRoundState()
    setStatus('idle')
    setTtsLoading(false)
    updateTeamStatus(currentTeamId, 'pending')

    // 5. 通知服务端删除旧 session（非阻塞）
    if (oldSessionId) {
      fetch('/api/session/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: oldSessionId }),
      }).catch(() => {
        // 非关键路径，失败不阻断
      })
    }
  }

  const handleNext = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }

    const currentIndex = teams.findIndex((team) => team.id === currentTeamId)
    if (currentIndex < 0 || currentIndex >= teams.length - 1) {
      return
    }

    resetRoundState()
    setStatus('idle')
    setCurrentTeamId(teams[currentIndex + 1].id)
  }

  const completedCount = teams.filter((team) => team.status === 'completed').length
  const canStart = status === 'idle'
  const canEnd = status === 'recording' && asrMode === 'mock'
  const canNext = status === 'completed' && currentTeam.order < teams.length
  const canRestart = status !== 'idle' && status !== 'analyzing'
  const isFinalTeam = currentTeam.order === teams.length
  const currentTeamCompleted = currentTeam.status === 'completed'
  const isRealAsrRecording = status === 'recording' && asrMode === 'step'

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#dbeafe,_#f6f7fb_45%,_#eef2ff_100%)]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8">
        <header className="rounded-[28px] bg-slate-950 px-6 py-6 text-white shadow-xl shadow-slate-900/10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-100">
                Live Event Console
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">参赛队展示 活动控制台</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">
                4 支队伍英文展示 · 即时百分制评分 · 中文点评播报。当前版本聚焦活动现场操作效率与结果展示清晰度。
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <div className="text-xs text-slate-300">当前队伍</div>
                <div className="mt-2 text-lg font-semibold">{currentTeam.name}</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <div className="text-xs text-slate-300">当前状态</div>
                <div className="mt-2 text-lg font-semibold">
                  {status === 'idle' && '待开始'}
                  {status === 'recording' && '采集中'}
                  {status === 'analyzing' && '分析中'}
                  {status === 'completed' && '已完成'}
                  {status === 'broadcasting' && '播报中'}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3">
                <div className="text-xs text-slate-300">完成进度</div>
                <div className="mt-2 text-lg font-semibold">{completedCount} / {teams.length}</div>
              </div>
            </div>
          </div>
        </header>

        {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        {/* ASR 模式选择 */}
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">语音识别模式</h2>
              <p className="mt-1 text-sm text-gray-500">Mock 模式使用模拟转写，Step 模式使用 StepAudio 2.5 实时语音识别</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAsrMode('mock')}
                disabled={status !== 'idle'}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  asrMode === 'mock'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                } disabled:opacity-50`}
              >
                Mock 模式
              </button>
              <button
                type="button"
                onClick={() => setAsrMode('step')}
                disabled={status !== 'idle'}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  asrMode === 'step'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                } disabled:opacity-50`}
              >
                StepAudio ASR
              </button>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
          <TeamSwitcher teams={teams} currentTeamId={currentTeamId} disabled={status === 'recording' || status === 'analyzing'} onSelect={setCurrentTeamId} />

          <div className="grid gap-6">
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">当前队伍</h2>
                  <p className="mt-1 text-sm text-gray-500">{currentTeam.name} · 第 {currentTeam.order} 队 · 英文产品介绍与设计理念展示</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {asrMode === 'mock' ? 'Mock 模式' : 'StepAudio ASR'}
                  </span>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {currentTeam.status === 'completed' ? '本队已完成' : currentTeam.status === 'recording' ? '本队展示中' : '等待本队开始'}
                  </span>
                  <button
                    type="button"
                    onClick={handleRestart}
                    disabled={!canRestart}
                    className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    重来
                  </button>
                </div>
              </div>
            </section>

            <SessionControls
              canStart={canStart}
              canEnd={canEnd}
              canNext={canNext}
              autoBroadcast={autoBroadcast}
              onStart={handleStart}
              onEnd={handleEnd}
              onNext={handleNext}
              onToggleAutoBroadcast={() => setAutoBroadcast((value) => !value)}
            />

            {/* Real ASR 模式：录音面板 */}
            {asrMode === 'step' && (
              <AudioInputPanel
                key={sessionId ?? 'no-session'}
                disabled={!isRealAsrRecording}
                onRecordingComplete={handleAsrRecordingComplete}
                onError={setError}
              />
            )}

            <div className="grid gap-6 2xl:grid-cols-[1.1fr_0.9fr]">
              <TranscriptPanel transcript={transcript} />
              <div className="grid gap-6">
                <div className={showResultReveal ? 'result-reveal result-pulse' : undefined}>
                  <ScoreCard score={score} />
                </div>
                <div className={showResultReveal ? 'result-reveal' : undefined}>
                  <BroadcastPanel
                    broadcastText={broadcastText}
                    autoBroadcast={autoBroadcast}
                    disabled={!broadcastText || ttsLoading}
                    loading={ttsLoading}
                    onPlay={() => broadcastText && handlePlayBroadcast(broadcastText)}
                  />
                </div>
              </div>
            </div>

            <div className={showResultReveal ? 'result-reveal' : undefined}>
              <CommentPanel comment={comment} />
            </div>

            {currentTeamCompleted ? (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm result-reveal">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-emerald-800">{currentTeam.name} 结果已公布</h3>
                    <p className="mt-1 text-sm leading-7 text-emerald-700">
                      本队的分数、点评与中文播报已经完成。{isFinalTeam ? '当前已是最后一队，可结束本场活动。' : '现在可以切换到下一队继续活动流程。'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm">
                    {isFinalTeam ? '全部队伍流程已完成' : '建议下一步：点击"下一队"'}
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
