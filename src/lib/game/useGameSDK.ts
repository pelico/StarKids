"use client"

/**
 * useGameSDK — 游戏接入平台的统一客户端 Hook
 *
 * 用法:
 *   const sdk = useGameSDK({ gameModuleId: "dress-up-quiz" })
 *   sdk.start()                 // 由游戏在"开始"按钮触发
 *   sdk.reportAnswer({...})     // 每次答题
 *   sdk.awardStars(5)           // 通关奖励
 *   sdk.leave()                 // 退出游戏时
 *
 * 会话生命周期由 Hook 自动管理 (心跳/结束), 游戏只关心玩法。
 */

import { useCallback, useEffect, useRef, useState } from "react"
import {
  startGameSession,
  sendHeartbeat,
  endGameSession,
  submitAnswer,
} from "@/lib/actions/games"
import type { GameInputMode, AnswerResult } from "@/lib/game/types"

const HEARTBEAT_INTERVAL_MS = 10_000

export function useGameSDK(options: {
  gameModuleId: string
  inputMode?: GameInputMode
  /** true = 挂载即自动开始会话 (答题类游戏); false = 游戏自行调用 start() */
  autoStart?: boolean
}) {
  const { gameModuleId, inputMode = "touch", autoStart = true } = options

  const [sessionId, setSessionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const sessionRef = useRef<string | null>(null)
  const startedRef = useRef(false)

  const begin = useCallback(async () => {
    if (startedRef.current) return
    startedRef.current = true
    try {
      const { sessionId: sid } = await startGameSession(gameModuleId, inputMode)
      sessionRef.current = sid
      setSessionId(sid)
    } catch (e) {
      setError(e instanceof Error ? e.message : "会话启动失败")
      startedRef.current = false
    }
  }, [gameModuleId, inputMode])

  // 自动开始
  useEffect(() => {
    if (autoStart) begin()
  }, [autoStart, begin])

  // 心跳
  useEffect(() => {
    if (!sessionId) return
    const timer = setInterval(() => {
      sendHeartbeat(sessionId).catch(() => {})
    }, HEARTBEAT_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [sessionId])

  // 结束会话 (卸载 + 关闭标签页兜底)
  useEffect(() => {
    const finish = () => {
      const sid = sessionRef.current
      if (sid) endGameSession(sid).catch(() => {})
      sessionRef.current = null
      startedRef.current = false
    }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") finish()
    }
    window.addEventListener("pagehide", finish)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("pagehide", finish)
      document.removeEventListener("visibilitychange", onVisibility)
      finish()
    }
  }, [])

  const reportAnswer = useCallback(
    async (report: { questionId: string; selectedIndex: number; timeSpentMs: number; usedHint?: boolean }): Promise<AnswerResult | null> => {
      const sid = sessionRef.current
      if (!sid) return null
      try {
        return await submitAnswer({ ...report, sessionId: sid })
      } catch (e) {
        console.error("答题上报失败", e)
        return null
      }
    },
    [],
  )

  return { sessionId, error, start: begin, reportAnswer }
}
