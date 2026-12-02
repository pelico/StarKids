"use server"

/**
 * GameSDK 服务端实现
 *
 * 原则:
 * 1. 答案判定在服务端 — 题目下发时剥离 answerIndex, 前端不可作弊
 * 2. 星星发放走 StarKids 积分体系 (PointLog + currentPoints), 与商城/任务互通
 * 3. 所有埋点字段与 schema 终版一致, 升级只加不改
 */

import { auth } from "@/auth"
import { prisma } from "@/lib/db"
import { revalidatePath } from "next/cache"
import type { LobbyGame, GameInputMode, QuizQuestion, AnswerResult, WardrobeItemDTO, EquippedMap, BlindBoxResult, QuestionContent } from "@/lib/game/types"
import { nextMastery, statusOf, starsFor, bucketOf, pickFromBuckets, type Bucket, type MasteryStatus } from "@/lib/learning/engine"

const HEARTBEAT_SECONDS = 10
const BLIND_BOX_COST = 10
const STARS_PER_CORRECT = 2

/** 稀有度权重: 盲盒抽奖用 */
const RARITY_WEIGHT: Record<string, number> = {
  common: 50,
  rare: 30,
  epic: 15,
  legendary: 5,
}

// ── 内部工具 ───────────────────────────────────────────────────────────────

async function requireMember() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("请先登录")
  const member = await prisma.familyMember.findFirst({
    where: { userId: session.user.id },
  })
  if (!member) throw new Error("你还未加入家庭")
  return member
}

/** 发放/扣除积分并记流水 (与 StarKids 商城逻辑同构) */
async function adjustPoints(
  memberId: string,
  amount: number,
  note: string,
  referenceId: string,
) {
  const member = await prisma.familyMember.update({
    where: { id: memberId },
    data: { currentPoints: { increment: amount } },
  })
  await prisma.pointLog.create({
    data: {
      memberId,
      amount,
      reason: amount >= 0 ? "GAME_REWARD" : "GAME_SHOP",
      referenceId,
      referenceType: "GameSession",
      note,
      balanceAfter: member.currentPoints,
    },
  })
  return member.currentPoints
}

// ── 大厅与会话 ───────────────────────────────────────────────────────────

export async function getGameLobby(inputMode?: GameInputMode) {
  const member = await requireMember()

  const games = await prisma.gameModule.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ familyId: null }, { familyId: member.familyId }],
    },
    orderBy: { sortOrder: "asc" },
  })

  const result: (LobbyGame & { recommended: boolean })[] = games
    .map((g) => {
      let input: string[] = []
      try {
        input = JSON.parse(g.input)
      } catch {
        input = ["touch"]
      }
      return {
        id: g.id,
        name: g.name,
        description: g.description,
        icon: g.icon,
        category: g.category,
        input: input as GameInputMode[],
        minAge: g.minAge,
        maxAge: g.maxAge,
        entryPath: g.entryPath,
        // 年龄适配推荐: 孩子年龄落在区间内则置顶推荐
        recommended: member.age != null && member.age >= g.minAge && member.age <= g.maxAge,
      }
    })
    // TV 模式下过滤掉不支持遥控器的游戏
    .filter((g) => !inputMode || g.input.includes(inputMode))

  result.sort((a, b) => Number(b.recommended) - Number(a.recommended))
  return result
}

export async function startGameSession(gameModuleId: string, inputMode: GameInputMode = "touch") {
  const member = await requireMember()
  const game = await prisma.gameModule.findUnique({ where: { id: gameModuleId } })
  if (!game || game.status !== "ACTIVE") throw new Error("游戏不存在或已下架")

  const session = await prisma.playSession.create({
    data: {
      gameModuleId,
      memberId: member.id,
      inputMode,
    },
  })
  return { sessionId: session.id, points: member.currentPoints }
}

export async function sendHeartbeat(sessionId: string) {
  const member = await requireMember()
  await prisma.playSession.updateMany({
    where: { id: sessionId, memberId: member.id, endedAt: null },
    data: { durationSeconds: { increment: HEARTBEAT_SECONDS } },
  })
}

export async function endGameSession(sessionId: string) {
  const member = await requireMember()
  await prisma.playSession.updateMany({
    where: { id: sessionId, memberId: member.id, endedAt: null },
    data: { endedAt: new Date() },
  })
}

// ── 题目与答题 ───────────────────────────────────────────────────────────

/**
 * 动态下发题目 (学习引擎: 按熟练度加权出题)
 *
 * 题目池 = 游戏专属题 + 通用题库题 (挂知识点、已过审核)
 * 配比: 70% 薄弱 + 20% 巩固 + 10% 新知识; 已掌握仅兜底
 */
export async function getQuizQuestions(gameModuleId: string, count = 10): Promise<QuizQuestion[]> {
  const member = await requireMember()

  const questions = await prisma.question.findMany({
    where: {
      isActive: true,
      reviewStatus: "approved",
      OR: [{ gameModuleId }, { gameModuleId: null }],
      gameModule: { status: "ACTIVE" },
    },
    include: { knowledgePoint: true },
  })
  if (questions.length === 0) return []

  // 该成员在各知识点的熟练度
  const kpIds = [...new Set(questions.map((q) => q.kpId).filter((x): x is string => !!x))]
  const masteryRows = await prisma.masteryState.findMany({
    where: { memberId: member.id, knowledgePointId: { in: kpIds } },
  })

  // 分桶 (weak 桶内按熟练度升序 → 最薄弱优先)
  const buckets: Record<Bucket, number[]> = { weak: [], mid: [], new: [], mastered: [] }
  const masteryValue = new Map<number, number>()
  questions.forEach((q, i) => {
    const row = q.kpId ? masteryRows.find((r) => r.knowledgePointId === q.kpId) : undefined
    buckets[bucketOf(row?.status as MasteryStatus | undefined)].push(i)
    masteryValue.set(i, row?.mastery ?? 0)
  })
  buckets.weak.sort((a, b) => (masteryValue.get(a) ?? 0) - (masteryValue.get(b) ?? 0))

  const selected = pickFromBuckets(buckets, count).sort(() => Math.random() - 0.5)

  return selected.map((i) => {
    const q = questions[i]
    const content = JSON.parse(q.content) as QuestionContent
    return {
      id: q.id,
      knowledgeTag: q.knowledgeTag,
      difficulty: q.difficulty,
      content: {
        text: content.text,
        options: content.options,
        speakText: content.speakText,
        illustration: content.illustration,
      },
    }
  })
}

/** 答题上报: 服务端判定正误 + 记埋点 + 更新熟练度 + 按掌握状态发星星 */
export async function submitAnswer(report: {
  sessionId: string
  questionId: string
  selectedIndex: number
  timeSpentMs: number
  usedHint?: boolean
}): Promise<AnswerResult> {
  const member = await requireMember()

  const session = await prisma.playSession.findFirst({
    where: { id: report.sessionId, memberId: member.id },
  })
  if (!session) throw new Error("会话不存在")

  const question = await prisma.question.findUnique({ where: { id: report.questionId } })
  if (!question) throw new Error("题目不存在")

  const content = JSON.parse(question.content) as QuestionContent & { answerIndex: number }
  const isCorrect = report.selectedIndex === content.answerIndex

  // 连对统计 (同会话内最近连续答对次数)
  const recentAttempts = await prisma.attempt.findMany({
    where: { sessionId: report.sessionId },
    orderBy: { createdAt: "desc" },
    take: 20,
  })
  let streak = 0
  for (const a of recentAttempts) {
    if (a.isCorrect) streak++
    else break
  }
  const currentStreak = isCorrect ? streak + 1 : 0

  await prisma.attempt.create({
    data: {
      sessionId: report.sessionId,
      memberId: member.id,
      questionId: question.id,
      knowledgeTag: question.knowledgeTag,
      isCorrect,
      timeSpentMs: Math.min(report.timeSpentMs, 5 * 60 * 1000), // 上限5分钟防脏数据
      usedHint: report.usedHint ?? false,
      answerText: content.options[report.selectedIndex] ?? String(report.selectedIndex),
    },
  })

  // ── 学习引擎: 更新熟练度档案 + 按掌握状态决定收益 ──
  let masteryInfo: AnswerResult["mastery"]
  let starsEarned = 0

  const kpId = question.kpId ?? (await findKpIdByTag(question.knowledgeTag))
  if (kpId) {
    const prev = await prisma.masteryState.findUnique({
      where: { memberId_knowledgePointId: { memberId: member.id, knowledgePointId: kpId } },
    })
    const statusBefore = (prev?.status ?? "learning") as MasteryStatus
    const before = prev?.mastery ?? 0
    const after = nextMastery(before, isCorrect, question.difficulty, currentStreak)
    const statusAfter = statusOf(after)

    await prisma.masteryState.upsert({
      where: { memberId_knowledgePointId: { memberId: member.id, knowledgePointId: kpId } },
      update: {
        mastery: after,
        status: statusAfter,
        attempts: { increment: 1 },
        correct: { increment: isCorrect ? 1 : 0 },
        lastPracticedAt: new Date(),
        avgTimeMs: prev?.avgTimeMs != null
          ? prev.avgTimeMs * 0.8 + report.timeSpentMs * 0.2 // EMA 平滑
          : report.timeSpentMs,
      },
      create: {
        memberId: member.id,
        knowledgePointId: kpId,
        mastery: after,
        status: statusAfter,
        attempts: 1,
        correct: isCorrect ? 1 : 0,
        lastPracticedAt: new Date(),
        avgTimeMs: report.timeSpentMs,
      },
    })

    masteryInfo = { statusBefore, statusAfter, before: Math.round(before), after: Math.round(after) }
    starsEarned = starsFor(statusBefore, isCorrect, currentStreak)
  } else {
    // 题目未挂知识点 (兜底: 保留旧行为)
    if (isCorrect) {
      starsEarned = STARS_PER_CORRECT + (currentStreak >= 3 ? 1 : 0)
    }
  }

  if (starsEarned > 0) {
    await adjustPoints(member.id, starsEarned, `游戏答题奖励 (${session.gameModuleId})`, report.sessionId)
    await prisma.playSession.update({
      where: { id: report.sessionId },
      data: { starsEarned: { increment: starsEarned } },
    })
  }

  revalidatePath("/kids")
  revalidatePath("/admin/learning")
  return { isCorrect, correctIndex: content.answerIndex, starsEarned, streak: currentStreak, mastery: masteryInfo }
}

/** knowledgeTag → 知识点 id (kpId 为空时的兜底映射) */
async function findKpIdByTag(tag: string): Promise<string | null> {
  const kp = await prisma.knowledgePoint.findUnique({ where: { key: tag }, select: { id: true } })
  return kp?.id ?? null
}

// ── 换装衣柜 ─────────────────────────────────────────────────────────────

export async function getWardrobe(gameModuleId: string): Promise<{
  items: WardrobeItemDTO[]
  equipped: EquippedMap
  points: number
}> {
  const member = await requireMember()

  const [items, grants, state] = await Promise.all([
    prisma.wardrobeItem.findMany({
      where: { gameModuleId },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.wardrobeGrant.findMany({ where: { memberId: member.id } }),
    prisma.kidOutfitState.findUnique({ where: { memberId: member.id } }),
  ])

  const ownedIds = new Set(grants.map((g) => g.itemId))
  let equipped: EquippedMap = {}
  try {
    equipped = JSON.parse(state?.equippedIds || "{}")
  } catch {
    equipped = {}
  }

  return {
    items: items.map((it) => ({
      id: it.id,
      name: it.name,
      category: it.category,
      rarity: it.rarity,
      price: it.price,
      svgData: it.svgData,
      zIndex: it.zIndex,
      owned: ownedIds.has(it.id) || it.price === 0,
    })),
    equipped,
    points: member.currentPoints,
  }
}

export async function equipOutfit(equipped: EquippedMap) {
  const member = await requireMember()
  // 校验所有权: 每个装备的 item 必须已拥有 (grant 存在或 price=0)
  const itemIds = Object.values(equipped)
  if (itemIds.length > 0) {
    const items = await prisma.wardrobeItem.findMany({ where: { id: { in: itemIds } } })
    const grants = await prisma.wardrobeGrant.findMany({
      where: { memberId: member.id, itemId: { in: itemIds } },
    })
    const ownedIds = new Set([
      ...grants.map((g) => g.itemId),
      ...items.filter((i) => i.price === 0).map((i) => i.id),
    ])
    for (const id of itemIds) {
      if (!ownedIds.has(id)) throw new Error("尚未解锁该装扮")
    }
  }

  await prisma.kidOutfitState.upsert({
    where: { memberId: member.id },
    update: { equippedIds: JSON.stringify(equipped) },
    create: { memberId: member.id, equippedIds: JSON.stringify(equipped) },
  })
}

// ── 直购 ─────────────────────────────────────────────────────────────────

/** 星星直购解锁装扮 (与盲盒并列的另一条解锁路径) */
export async function purchaseItem(itemId: string): Promise<{ ok: boolean; message: string }> {
  const member = await requireMember()

  const item = await prisma.wardrobeItem.findUnique({ where: { id: itemId } })
  if (!item) return { ok: false, message: "道具不存在" }
  if (item.price === 0) return { ok: true, message: "该装扮本来就免费，直接穿戴吧" }

  const existing = await prisma.wardrobeGrant.findFirst({
    where: { memberId: member.id, itemId },
  })
  if (existing) return { ok: true, message: "你已经拥有它啦" }

  if (member.currentPoints < item.price) {
    return { ok: false, message: `星星不够啦，还差 ${item.price - member.currentPoints} 颗` }
  }

  await prisma.$transaction(async (tx) => {
    await tx.wardrobeGrant.create({
      data: { itemId, memberId: member.id, source: "purchase", pointsSpent: item.price },
    })
    const updated = await tx.familyMember.update({
      where: { id: member.id },
      data: { currentPoints: { decrement: item.price } },
    })
    await tx.pointLog.create({
      data: {
        memberId: member.id,
        amount: -item.price,
        reason: "GAME_SHOP",
        referenceId: item.gameModuleId,
        referenceType: "WardrobeItem",
        note: `购买装扮「${item.name}」`,
        balanceAfter: updated.currentPoints,
      },
    })
  })

  revalidatePath("/kids/games/dress-up-quiz")
  return { ok: true, message: `已解锁「${item.name}」，快去穿戴吧！` }
}

// ── 盲盒 ─────────────────────────────────────────────────────────────────

export async function openBlindBox(gameModuleId: string): Promise<BlindBoxResult> {
  const member = await requireMember()

  if (member.currentPoints < BLIND_BOX_COST) {
    return { ok: false, item: null, refundStars: 0, message: `星星不够啦，还差 ${BLIND_BOX_COST - member.currentPoints} 颗` }
  }

  const [items, grants] = await Promise.all([
    prisma.wardrobeItem.findMany({ where: { gameModuleId } }),
    prisma.wardrobeGrant.findMany({ where: { memberId: member.id } }),
  ])
  const ownedIds = new Set(grants.map((g) => g.itemId))
  const unowned = items.filter((i) => !ownedIds.has(i.id) && i.price > 0)

  if (unowned.length === 0) {
    return { ok: false, item: null, refundStars: 0, message: "盲盒宝贝都被你收集完啦，真是太厉害了！" }
  }

  // 按稀有度加权随机
  const pool: typeof unowned = []
  for (const item of unowned) {
    const w = RARITY_WEIGHT[item.rarity] ?? 20
    for (let i = 0; i < w; i++) pool.push(item)
  }
  const picked = pool[Math.floor(Math.random() * pool.length)]

  await prisma.$transaction(async (tx) => {
    await tx.wardrobeGrant.create({
      data: { itemId: picked.id, memberId: member.id, source: "blindbox", pointsSpent: BLIND_BOX_COST },
    })
    const updated = await tx.familyMember.update({
      where: { id: member.id },
      data: { currentPoints: { decrement: BLIND_BOX_COST } },
    })
    await tx.pointLog.create({
      data: {
        memberId: member.id,
        amount: -BLIND_BOX_COST,
        reason: "GAME_SHOP",
        referenceId: gameModuleId,
        referenceType: "BlindBox",
        note: `盲盒开出「${picked.name}」`,
        balanceAfter: updated.currentPoints,
      },
    })
  })

  revalidatePath("/kids/games/dress-up-quiz")
  return {
    ok: true,
    item: {
      id: picked.id,
      name: picked.name,
      category: picked.category,
      rarity: picked.rarity,
      price: picked.price,
      svgData: picked.svgData,
      zIndex: picked.zIndex,
      owned: true,
    },
    refundStars: 0,
    message: `恭喜！开出了「${picked.name}」`,
  }
}
