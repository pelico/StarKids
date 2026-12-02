/**
 * 学习引擎 — 熟练度 / 收益 / 出题策略 (纯逻辑, 与 DB 解耦)
 *
 * 设计要点:
 * - mastery ∈ [0,100], 答对涨 (难度与连对加成), 答错跌
 * - 已掌握 (>=80) 答错大幅回退 → 自动"重新学习", 收益恢复 → 防止刷简单题的核心闭环
 * - 星星收益: 薄弱/巩固全额, 已掌握归零 (刷已会的题不赚钱)
 * - 出题配比: 70% 薄弱 + 20% 巩固 + 10% 新知识, mastered 仅兜底
 */

export type MasteryStatus = "learning" | "consolidating" | "mastered"

export const MASTERY_THRESHOLDS = { consolidating: 40, mastered: 80 } as const

export function statusOf(mastery: number): MasteryStatus {
  if (mastery >= MASTERY_THRESHOLDS.mastered) return "mastered"
  if (mastery >= MASTERY_THRESHOLDS.consolidating) return "consolidating"
  return "learning"
}

/** 计算答题后的熟练度 */
export function nextMastery(
  prev: number,
  isCorrect: boolean,
  difficulty: number,
  streak: number,
): number {
  if (isCorrect) {
    let gain = 8 + (difficulty - 1) * 2 // 难度越高涨越快: 8~16
    if (streak >= 3) gain *= 1.5 // 连对加速
    return Math.min(100, prev + gain)
  }
  // 答错: 已掌握大幅回退 (重新学习), 其他情况小幅回落
  return Math.max(0, prev >= MASTERY_THRESHOLDS.mastered ? prev * 0.6 : prev - 10)
}

/** 星星收益 (答题前的熟练状态决定) */
export function starsFor(status: MasteryStatus, isCorrect: boolean, streak: number): number {
  if (!isCorrect) return 0
  if (status === "mastered") return 0 // 已掌握 → 不给星, 引导学新内容
  let stars = 2
  if (streak >= 3) stars += 1 // 连对奖励保留
  return stars
}

export type Bucket = "weak" | "mid" | "new" | "mastered"

export function bucketOf(status: MasteryStatus | undefined): Bucket {
  if (!status) return "new"
  if (status === "mastered") return "mastered"
  if (status === "learning") return "weak"
  return "mid"
}

/** 出题配比: 返回每桶应取数量 (和 === count) */
export function questionPlan(count: number): Record<Bucket, number> {
  const weak = Math.ceil(count * 0.7)
  const mid = Math.ceil(count * 0.2)
  return { weak, mid, new: Math.max(0, count - weak - mid), mastered: 0 }
}

/** 按配比从各桶抽题, 不足时按 weak→mid→new→mastered 顺序补齐 */
export function pickFromBuckets(
  buckets: Record<Bucket, number[]>, // 桶内为题目下标 (已按薄弱优先排序)
  count: number,
): number[] {
  const plan = questionPlan(count)
  const order: Bucket[] = ["weak", "mid", "new", "mastered"]
  const picked: number[] = []

  for (const b of order) {
    const need = Math.min(plan[b], buckets[b].length)
    picked.push(...buckets[b].slice(0, need))
  }
  // 补齐 (某桶缺货时)
  for (const b of order) {
    if (picked.length >= count) break
    const rest = buckets[b].filter((i) => !picked.includes(i))
    picked.push(...rest.slice(0, count - picked.length))
  }
  return picked.slice(0, count)
}

/** 简单洗牌 (Fisher-Yates) */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
