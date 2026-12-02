"use client"

/**
 * QuestionPanel — 4 选 1 答题面板
 * 触屏点选 + 键盘 1-4 直选 + 方向键移动焦点 + Enter 确认 (TV 遥控器友好)。
 * 计时从题目出现开始, 用于 timeSpentMs 埋点。
 */

import { useCallback, useEffect, useRef, useState } from "react"
import type { QuizQuestion, AnswerResult } from "@/lib/game/types"
import { OpenMoji } from "@/components/ui/OpenMoji"

export function QuestionPanel({
  question,
  index,
  total,
  onAnswer,
}: {
  question: QuizQuestion
  index: number
  total: number
  onAnswer: (selectedIndex: number) => Promise<AnswerResult | null>
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const [result, setResult] = useState<AnswerResult | null>(null)
  const shownAt = useRef(Date.now())
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])

  // 每道题重置
  useEffect(() => {
    setSelected(null)
    setResult(null)
    shownAt.current = Date.now()
    optionRefs.current[0]?.focus()
  }, [question.id])

  const pick = useCallback(
    async (idx: number) => {
      if (result) return // 已作答
      setSelected(idx)
      const r = await onAnswer(idx)
      if (r) setResult(r)
    },
    [onAnswer, result],
  )

  // 键盘: 1-4 直选; 方向键移动焦点; Enter 由 button 原生触发
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (result) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          // 答题结束状态由父组件处理, 此处不响应
        }
        return
      }
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1
        if (idx < question.content.options.length) pick(idx)
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault()
        const current = optionRefs.current.findIndex((el) => el === document.activeElement)
        const total_ = question.content.options.length
        let next = current < 0 ? 0 : current
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % total_
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + total_) % total_
        optionRefs.current[next]?.focus()
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [pick, result, question])

  const speak = () => {
    const text = question.content.speakText || question.content.text
    try {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = "zh-CN"
      u.rate = 0.9
      speechSynthesis.cancel()
      speechSynthesis.speak(u)
    } catch {
      /* 浏览器不支持则静默 */
    }
  }

  const optionStyle = (idx: number) => {
    if (!result) {
      return selected === idx
        ? "bg-purple-300 ring-4 ring-purple-400"
        : "bg-white hover:bg-purple-50 focus-visible:ring-4 focus-visible:ring-purple-400"
    }
    if (idx === result.correctIndex) return "bg-green-200 ring-4 ring-green-400"
    if (idx === selected) return "bg-red-100 ring-2 ring-red-300"
    return "bg-white opacity-60"
  }

  return (
    <div className="rounded-3xl bg-white/95 p-5 shadow-md">
      {/* 进度 */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">
          第 {index + 1}/{total} 题
        </span>
        <button
          onClick={speak}
          className="text-2xl active:scale-90 focus-visible:ring-4 focus-visible:ring-purple-300 rounded-full p-1"
          aria-label="朗读题目"
        >
          <OpenMoji e="🔊" />
        </button>
      </div>
      <div className="h-2 bg-purple-50 rounded-full mt-2 overflow-hidden">
        <div className="h-full bg-purple-400 rounded-full transition-all" style={{ width: `${((index + 1) / total) * 100}%` }} />
      </div>

      {/* 题目 */}
      {question.content.illustration && <div className="text-center text-5xl mt-4">{question.content.illustration}</div>}
      <div className="font-kids text-2xl text-gray-800 text-center mt-4">{question.content.text}</div>

      {/* 选项 */}
      <div className="grid grid-cols-2 gap-3 mt-5">
        {question.content.options.map((opt, idx) => (
          <button
            key={idx}
            ref={(el) => {
              optionRefs.current[idx] = el
            }}
            onClick={() => pick(idx)}
            className={`relative rounded-2xl py-5 font-kids text-xl text-gray-700 shadow-sm transition-all active:scale-95 ${optionStyle(idx)}`}
          >
            <span className="absolute top-1 left-2 text-[10px] text-gray-400">{idx + 1}</span>
            {opt}
          </button>
        ))}
      </div>

      {/* 结果反馈 */}
      {result && (
        <div className={`mt-4 rounded-2xl p-4 text-center font-kids text-lg ${result.isCorrect ? "bg-green-50 text-green-600" : "bg-orange-50 text-orange-500"}`}>
          {result.isCorrect ? (
            <>
              {result.starsEarned === 0 && result.mastery?.statusAfter === "mastered" ? (
                <><OpenMoji e="🌟" /> 太厉害了，这个知识点你已经掌握啦！去挑战新内容赚星星吧</>
              ) : (
                <>
                  <OpenMoji e="🎉" /> 太棒了！ +{result.starsEarned} <OpenMoji e="⭐" />
                  {result.streak >= 3 && <span className="ml-2 text-sm">连对 {result.streak} 题！</span>}
                </>
              )}
            </>
          ) : (
            <><OpenMoji e="💪" /> 再想一想，正确答案是「{question.content.options[result.correctIndex]}」</>
          )}
        </div>
      )}
    </div>
  )
}
