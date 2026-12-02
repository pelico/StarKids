"use client"

/**
 * /admin/learning — 学习报告 (家长端)
 * 三科知识点熟练度总览: 掌握条 / 正确率 / 耗时 / 最近练习
 * 薄弱优先排序, 输出"建议练习"提示
 */

import { useState, useEffect, useCallback } from "react"
import { getLearningOverview } from "@/lib/actions/learning"
import { cn } from "@/lib/utils"
import { CardSkeleton } from "@/components/ui/Skeleton"
import { OpenMoji } from "@/components/ui/OpenMoji"

type KpReport = {
  id: string
  key: string
  name: string
  grade: number | null
  difficulty: number
  questionCount: number
  mastery: number
  status: string
  attempts: number
  correct: number
  accuracy: number | null
  avgTimeMs: number | null
  lastPracticedAt: string | null
}

type SubjectReport = { id: string; key: string; name: string; icon: string; points: KpReport[] }
type Kid = { id: string; nickname: string | null; age: number | null; avatar: string | null }

const STATUS_LABEL: Record<string, string> = {
  learning: "学习中",
  consolidating: "巩固中",
  mastered: "已掌握",
}

function masteryColor(m: number) {
  if (m >= 80) return "bg-candy-green"
  if (m >= 40) return "bg-candy-blue"
  return "bg-candy-orange"
}

function advice(p: KpReport): string | null {
  if (p.questionCount === 0) return "暂无题目，可去题库补充"
  if (p.attempts === 0) return "还没有练过，让孩子开始第一次挑战"
  if (p.mastery < 40) return "薄弱点，建议优先练习"
  if (p.mastery < 80 && p.accuracy !== null && p.accuracy < 70) return "正确率偏低，巩固中"
  return null
}

export default function AdminLearningPage() {
  const [data, setData] = useState<{ kids: Kid[]; currentKidId: string | null; subjects: SubjectReport[] } | null>(null)
  const [kidId, setKidId] = useState<string | null>(null)

  const load = useCallback(async (id?: string) => {
    const d = await getLearningOverview(id ?? undefined)
    setData(d)
    setKidId(d.currentKidId)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (!data) {
    return (
      <div className="p-6 space-y-4">
        <CardSkeleton />
      </div>
    )
  }

  // 薄弱优先: 每科内部按 mastery 升序, 但有题量=0 的放最后
  const sortPoints = (pts: KpReport[]) =>
    [...pts].sort((a, b) => {
      const aOk = a.questionCount > 0 ? 0 : 1
      const bOk = b.questionCount > 0 ? 0 : 1
      if (aOk !== bOk) return aOk - bOk
      return a.mastery - b.mastery
    })

  const tips: { subject: string; point: string; reason: string }[] = []
  for (const s of data.subjects) {
    for (const p of s.points) {
      const a = advice(p)
      if (a) tips.push({ subject: s.name, point: p.name, reason: a })
    }
  }

  return (
    <div className="p-6 space-y-5">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-warm-800">📈 学习报告</h1>
          <p className="text-sm text-warm-400 mt-1">各科知识点熟练度 · 答题数据自动回流</p>
        </div>
        {data.kids.length > 0 && (
          <div className="flex gap-2">
            {data.kids.map((k) => (
              <button
                key={k.id}
                onClick={() => load(k.id)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-semibold transition-colors",
                  k.id === kidId ? "bg-candy-purple text-white" : "bg-white text-warm-500 shadow-soft"
                )}
              >
                {k.nickname}{k.age ? ` (${k.age}岁)` : ""}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* 建议练习 */}
      {tips.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-card p-4">
          <h2 className="font-semibold text-warm-800 text-sm mb-2"><OpenMoji e="🎯" /> 建议关注</h2>
          <ul className="space-y-1.5">
            {tips.slice(0, 5).map((t, i) => (
              <li key={i} className="text-sm text-warm-600">
                <span className="font-semibold text-candy-orange">{t.subject} · {t.point}</span>
                <span className="text-warm-400"> — {t.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 三科明细 */}
      {data.subjects.map((s) => {
        const practiced = s.points.filter((p) => p.attempts > 0)
        const avgMastery = practiced.length
          ? Math.round(practiced.reduce((sum, p) => sum + p.mastery, 0) / practiced.length)
          : 0
        return (
          <div key={s.id} className="bg-white rounded-card shadow-soft p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-warm-800"><OpenMoji e={s.icon} /> {s.name}</h2>
              <span className="text-xs text-warm-400">
                {practiced.length > 0
                  ? `已练 ${practiced.length}/${s.points.length} 个知识点 · 平均掌握 ${avgMastery}%`
                  : "还没有练习记录"}
              </span>
            </div>
            <div className="space-y-3">
              {sortPoints(s.points).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-36 shrink-0">
                    <p className="text-sm font-semibold text-warm-700 truncate">{p.name}</p>
                    <p className="text-xs text-warm-300">
                      {p.grade ? `${p.grade}岁+ · ` : ""}题库 {p.questionCount} 题
                    </p>
                  </div>
                  <div className="flex-1 h-2.5 bg-warm-100 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-500", masteryColor(p.mastery))}
                      style={{ width: `${Math.max(p.mastery, 2)}%` }}
                    />
                  </div>
                  <span className="text-xs text-warm-500 w-10 text-right tabular-nums">{Math.round(p.mastery)}%</span>
                  <span className="text-xs text-warm-400 w-24 text-right tabular-nums">
                    {p.attempts > 0 ? `答题 ${p.attempts} 次 · 正确率 ${p.accuracy}%` : "未练习"}
                  </span>
                  <span className={cn(
                    "text-xs rounded-full px-2 py-0.5 w-16 text-center shrink-0",
                    p.status === "mastered" ? "bg-green-50 text-candy-green"
                      : p.status === "consolidating" ? "bg-blue-50 text-candy-blue"
                      : "bg-orange-50 text-candy-orange"
                  )}>
                    {STATUS_LABEL[p.status] ?? p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {data.kids.length === 0 && (
        <div className="text-center text-warm-400 py-12 bg-white rounded-card shadow-soft">
          家庭里还没有孩子档案
        </div>
      )}
    </div>
  )
}
