import { nextMastery, statusOf, starsFor, questionPlan, pickFromBuckets } from "../src/lib/learning/engine"

const assert = (cond: boolean, msg: string) => {
  if (!cond) { console.error("❌ " + msg); process.exit(1) }
  console.log("✓ " + msg)
}

assert(nextMastery(0, true, 1, 1) === 8, "learning 答对 +8")
assert(nextMastery(0, true, 5, 1) === 16, "difficulty5 答对 +16")
assert(nextMastery(0, true, 1, 3) === 12, "streak3 加成 ×1.5 = 12")
assert(nextMastery(50, false, 1, 0) === 40, "答错 -10")
assert(nextMastery(90, false, 1, 0) === 54, "mastered 答错回退 ×0.6")
assert(nextMastery(98, true, 5, 3) === 100, "上限 100 封顶")
assert(statusOf(0) === "learning" && statusOf(50) === "consolidating" && statusOf(80) === "mastered", "状态阈值 40/80")
assert(starsFor("learning", true, 1) === 2, "learning 答对 2★")
assert(starsFor("consolidating", true, 3) === 3, "consolidating 连对 3★")
assert(starsFor("mastered", true, 1) === 0, "mastered 答对 0★ (防刷星核心)")
assert(starsFor("learning", false, 1) === 0, "答错 0★")

const plan = questionPlan(10)
assert(plan.weak === 7 && plan.mid === 2 && plan.new === 1, "配比 7/2/1")

const buckets = { weak: [1, 2, 3, 4, 5], mid: [6, 7], new: [8], mastered: [9, 10] }
const picked = pickFromBuckets(buckets, 10)
assert(picked.length === 10 && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((i) => picked.includes(i)), "桶不足时按顺序补齐到 10")

const sparse = pickFromBuckets({ weak: [1], mid: [], new: [], mastered: [2, 3] }, 5)
assert(sparse.length === 3 && sparse.includes(1) && sparse.includes(2), "题池小于请求数时取全部可用")

console.log("\n全部断言通过 ✅")
