"use client"

/**
 * dress-up-quiz — 换装小课堂 (Phase 0 首个游戏)
 *
 * 玩法闭环: 装扮时间(自由换装) → 开始答题(10题) → 赚星星 → 抽盲盒解锁新服装
 * 数据闭环: GameSDK 埋点(attempt/session) → StarKids 积分钱包 → 衣柜解锁
 *
 * 键盘: 答题面板支持 1-4 直选 + 方向键 + Enter (TV 遥控器兼容)。
 */

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { PageTransition } from "@/components/ui/PageTransition"
import { CharacterStage } from "@/components/game/dressup/CharacterStage"
import { WardrobePanel } from "@/components/game/dressup/WardrobePanel"
import { QuestionPanel } from "@/components/game/dressup/QuestionPanel"
import { BlindBoxModal } from "@/components/game/dressup/BlindBoxModal"
import { useGameSDK } from "@/lib/game/useGameSDK"
import { OpenMoji } from "@/components/ui/OpenMoji"
import { getWardrobe, equipOutfit, getQuizQuestions, openBlindBox, purchaseItem } from "@/lib/actions/games"
import type { WardrobeItemDTO, EquippedMap, QuizQuestion, BlindBoxResult, AnswerResult } from "@/lib/game/types"

const GAME_ID = "dress-up-quiz"
const QUESTIONS_PER_ROUND = 10

type Screen = "dressup" | "quiz" | "summary"

export default function DressUpQuizPage() {
  const [screen, setScreen] = useState<Screen>("dressup")
  const [items, setItems] = useState<WardrobeItemDTO[]>([])
  const [equipped, setEquipped] = useState<EquippedMap>({})
  const [points, setPoints] = useState(0)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [qIndex, setQIndex] = useState(0)
  const [roundStars, setRoundStars] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [blindBox, setBlindBox] = useState<BlindBoxResult | null>(null)
  const [opening, setOpening] = useState(false)

  const sdk = useGameSDK({ gameModuleId: GAME_ID, inputMode: "touch" })

  // 当前题目出现的时间戳 (供 timeSpentMs 埋点)
  const quizStartRef = useRef(Date.now())
  useEffect(() => {
    quizStartRef.current = Date.now()
  }, [qIndex, questions, screen])

  // 加载衣柜数据
  const loadWardrobe = useCallback(async () => {
    try {
      const w = await getWardrobe(GAME_ID)
      setItems(w.items)
      setEquipped(w.equipped)
      setPoints(w.points)
    } catch (e) {
      console.error(e)
    }
  }, [])

  useEffect(() => {
    loadWardrobe()
  }, [loadWardrobe])

  // 穿戴道具
  const handleEquip = useCallback(async (category: string, itemId: string) => {
    setEquipped((prev) => {
      const next = { ...prev }
      if (!itemId) delete next[category]
      else next[category] = itemId
      equipOutfit(next).catch(() => {})
      return next
    })
  }, [])

  // 星星直购解锁
  const handleBuy = useCallback(
    async (item: WardrobeItemDTO) => {
      const r = await purchaseItem(item.id)
      if (r.ok) loadWardrobe()
      return r
    },
    [loadWardrobe],
  )

  // 当前穿着的道具 (供舞台渲染)
  const equippedLayers = Object.entries(equipped)
    .map(([cat, id]) => {
      const item = items.find((i) => i.id === id && i.category === cat)
      return item ? { svgData: item.svgData, zIndex: item.zIndex, category: cat } : null
    })
    .filter((x): x is { svgData: string; zIndex: number; category: string } => x !== null)

  // 开始答题
  const startQuiz = useCallback(async () => {
    const qs = await getQuizQuestions(GAME_ID, QUESTIONS_PER_ROUND)
    if (qs.length === 0) {
      alert("题库还在准备中，稍后再来～")
      return
    }
    setQuestions(qs)
    setQIndex(0)
    setRoundStars(0)
    setCorrectCount(0)
    setScreen("quiz")
    await sdk.start()
  }, [sdk])

  // 答题回调
  const handleAnswer = useCallback(
    async (selectedIndex: number): Promise<AnswerResult | null> => {
      const q = questions[qIndex]
      if (!q) return null
      const result = await sdk.reportAnswer({
        questionId: q.id,
        selectedIndex,
        timeSpentMs: Date.now() - quizStartRef.current,
        usedHint: false,
      })
      if (result) {
        setRoundStars((s) => s + result.starsEarned)
        if (result.isCorrect) setCorrectCount((c) => c + 1)
      }
      return result
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sdk, questions, qIndex],
  )

  // 下一题 / 结束
  const nextQuestion = useCallback(() => {
    if (qIndex + 1 >= questions.length) {
      setScreen("summary")
      loadWardrobe() // 刷新星星余额
    } else {
      setQIndex((i) => i + 1)
    }
  }, [qIndex, questions.length, loadWardrobe])

  // 抽盲盒
  const handleOpenBox = useCallback(async () => {
    setOpening(true)
    try {
      const r = await openBlindBox(GAME_ID)
      setBlindBox(r)
      loadWardrobe()
    } finally {
      setOpening(false)
    }
  }, [loadWardrobe])

  return (
    <PageTransition className="p-5 pb-24">
      {/* 顶栏 */}
      <div className="flex items-center justify-between pt-4">
        <Link href="/kids/games" className="text-2xl active:scale-90 focus-visible:ring-4 focus-visible:ring-purple-300 rounded-full p-1" aria-label="返回大厅">
          ⬅️
        </Link>
        <h1 className="font-kids text-2xl text-candy-purple"><OpenMoji e="👗" /> 换装小课堂</h1>
        <div className="font-bold text-amber-500 bg-amber-50 rounded-full px-3 py-1 text-sm"><OpenMoji e="⭐" /> {points}</div>
      </div>

      {screen === "dressup" && (
        <div className="mt-4 space-y-4">
          {/* 人物舞台 */}
          <div className="rounded-3xl bg-gradient-to-b from-sky-50 to-pink-50 p-4 flex justify-center">
            <CharacterStage equippedItems={equippedLayers} />
          </div>

          {/* 衣柜 */}
          <WardrobePanel items={items} equipped={equipped} onEquip={handleEquip} onBuy={handleBuy} />

          {/* 开始答题 */}
          <button
            onClick={startQuiz}
            className="w-full py-4 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white font-kids text-xl shadow-lg active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
          >
            <OpenMoji e="✏️" /> 开始答题（{QUESTIONS_PER_ROUND} 题）赢星星
          </button>
        </div>
      )}

      {screen === "quiz" && questions.length > 0 && (
        <div className="mt-4">
          <QuestionPanel
            key={questions[qIndex].id}
            question={questions[qIndex]}
            index={qIndex}
            total={questions.length}
            onAnswer={handleAnswer}
          />
          {sdk.error && <div className="text-red-500 text-sm mt-2">{sdk.error}</div>}
          {/* 下一题按钮 (答题后才可点) */}
          <button
            onClick={nextQuestion}
            className="w-full mt-4 py-3 rounded-full bg-purple-100 text-purple-600 font-kids text-lg active:scale-95 disabled:opacity-40 focus-visible:ring-4 focus-visible:ring-purple-300"
          >
            {qIndex + 1 >= questions.length ? "🏁 完成本轮" : "下一题 ▶"}
          </button>
        </div>
      )}

      {screen === "summary" && (
        <div className="mt-6 text-center space-y-5">
          <div className="text-7xl">{correctCount >= 7 ? "🏆" : correctCount >= 4 ? "🌟" : "💪"}</div>
          <div className="font-kids text-2xl text-gray-700">
            答对 {correctCount}/{questions.length} 题
          </div>
          <div className="font-kids text-xl text-amber-500">本轮赚取 <OpenMoji e="⭐" /> {roundStars}</div>

          <button
            onClick={handleOpenBox}
            disabled={opening}
            className="w-full py-4 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 text-white font-kids text-xl shadow-lg active:scale-95 disabled:opacity-50 focus-visible:ring-4 focus-visible:ring-amber-300"
          >
            <OpenMoji e="🎁" /> 抽盲盒（10 <OpenMoji e="⭐" />/次）
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => setScreen("dressup")}
              className="flex-1 py-3 rounded-full bg-purple-100 text-purple-600 font-kids text-lg active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
            >
              <OpenMoji e="👗" /> 回去打扮
            </button>
            <button
              onClick={startQuiz}
              className="flex-1 py-3 rounded-full bg-purple-400 text-white font-kids text-lg active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
            >
              <OpenMoji e="🔁" /> 再来一轮
            </button>
          </div>
        </div>
      )}

      <BlindBoxModal result={blindBox} onClose={() => setBlindBox(null)} />
    </PageTransition>
  )
}
