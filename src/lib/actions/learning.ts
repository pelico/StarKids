"use server"

/**
 * 学习引擎 — 家长端 Server Actions
 * 题库管理 (查看/审核/启停/新增/删除) + 学习报告数据
 */

import { auth } from "@/auth"
import { prisma } from "@/lib/db"
import { revalidatePath } from "next/cache"

type QuestionFindWhere = NonNullable<Parameters<typeof prisma.question.findMany>[0]>["where"]

async function requireParent() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("请先登录")
  const member = await prisma.familyMember.findFirst({
    where: { userId: session.user.id, role: "PARENT" },
  })
  if (!member) throw new Error("只有家长才能操作")
  return member
}

// ── 学习报告 ─────────────────────────────────────────────────────────────

export async function getLearningOverview(kidId?: string) {
  const parent = await requireParent()

  // 家庭内孩子列表 (供切换)
  const kids = await prisma.familyMember.findMany({
    where: { familyId: parent.familyId, role: "KID" },
    select: { id: true, nickname: true, age: true, avatar: true },
    orderBy: { createdAt: "asc" },
  })
  const targetId = kidId && kids.some((k) => k.id === kidId) ? kidId : kids[0]?.id

  const subjects = await prisma.subject.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      points: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  })

  const masteryRows = targetId
    ? await prisma.masteryState.findMany({ where: { memberId: targetId } })
    : []
  const mByKp = new Map(masteryRows.map((r) => [r.knowledgePointId, r]))

  const data = subjects.map((s) => ({
    id: s.id,
    key: s.key,
    name: s.name,
    icon: s.icon,
    points: s.points.map((p) => {
      const m = mByKp.get(p.id)
      const accuracy = m && m.attempts > 0 ? Math.round((m.correct / m.attempts) * 100) : null
      return {
        id: p.id,
        key: p.key,
        name: p.name,
        grade: p.grade,
        difficulty: p.difficulty,
        questionCount: 0, // 由调用方填充或单独统计
        mastery: m?.mastery ?? 0,
        status: m?.status ?? "learning",
        attempts: m?.attempts ?? 0,
        correct: m?.correct ?? 0,
        accuracy,
        avgTimeMs: m?.avgTimeMs ?? null,
        lastPracticedAt: m?.lastPracticedAt?.toISOString() ?? null,
      }
    }),
  }))

  // 统计每个知识点的题量
  const counts = await prisma.question.groupBy({
    by: ["kpId"],
    where: { isActive: true, reviewStatus: "approved", kpId: { not: null } },
    _count: { id: true },
  })
  const cByKp = new Map(counts.map((c) => [c.kpId, c._count.id]))
  for (const s of data) for (const p of s.points) p.questionCount = cByKp.get(p.id) ?? 0

  return { kids, currentKidId: targetId ?? null, subjects: data }
}

// ── 题库管理 ─────────────────────────────────────────────────────────────

export type QuestionBankFilter = {
  subjectKey?: string
  kpKey?: string
  review?: "all" | "approved" | "pending"
  keyword?: string
}

export async function getQuestionBank(filter: QuestionBankFilter = {}) {
  await requireParent()

  const where: QuestionFindWhere = {}
  if (filter.review === "approved") where.reviewStatus = "approved"
  else if (filter.review === "pending") where.reviewStatus = "pending"
  if (filter.kpKey) where.knowledgeTag = filter.kpKey
  if (filter.subjectKey && !filter.kpKey) where.knowledgeTag = { startsWith: filter.subjectKey + ":" }
  if (filter.keyword) {
    // content 是 JSON 字符串, SQLite 无 contains JSON 支持 → 取出后内存过滤
  }

  const questions = await prisma.question.findMany({
    where,
    include: { knowledgePoint: { select: { name: true, subject: { select: { key: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  })

  const parsed = questions.map((q) => {
    let content: { text?: string; options?: string[]; answerIndex?: number } = {}
    try {
      content = JSON.parse(q.content)
    } catch { /* ignore */ }
    return {
      id: q.id,
      text: content.text ?? "",
      options: content.options ?? [],
      answerIndex: content.answerIndex ?? -1,
      knowledgeTag: q.knowledgeTag,
      kpName: q.knowledgePoint?.name ?? q.knowledgeTag,
      subjectName: q.knowledgePoint?.subject?.name ?? null,
      difficulty: q.difficulty,
      isActive: q.isActive,
      reviewStatus: q.reviewStatus,
      source: q.source,
      createdAt: q.createdAt.toISOString(),
    }
  })

  return filter.keyword
    ? parsed.filter((q) => q.text.includes(filter.keyword!) || q.options.some((o) => o.includes(filter.keyword!)))
    : parsed
}

export async function setQuestionReview(questionId: string, status: "approved" | "pending") {
  await requireParent()
  await prisma.question.update({ where: { id: questionId }, data: { reviewStatus: status } })
  revalidatePath("/admin/questions")
}

export async function toggleQuestionActive(questionId: string) {
  await requireParent()
  const q = await prisma.question.findUnique({ where: { id: questionId }, select: { isActive: true } })
  if (!q) return
  await prisma.question.update({ where: { id: questionId }, data: { isActive: !q.isActive } })
  revalidatePath("/admin/questions")
}

export async function deleteQuestion(questionId: string) {
  await requireParent()
  await prisma.question.delete({ where: { id: questionId } })
  revalidatePath("/admin/questions")
}

export async function createQuestion(input: {
  kpKey: string
  text: string
  options: string[]
  answerIndex: number
  difficulty?: number
  speakText?: string
  illustration?: string
}) {
  await requireParent()

  const kp = await prisma.knowledgePoint.findUnique({ where: { key: input.kpKey } })
  if (!kp) throw new Error("知识点不存在")

  if (input.options.length < 2 || input.answerIndex < 0 || input.answerIndex >= input.options.length) {
    throw new Error("选项配置有误")
  }

  await prisma.question.create({
    data: {
      gameModuleId: null,
      kpId: kp.id,
      knowledgeTag: kp.key,
      difficulty: input.difficulty ?? kp.difficulty,
      reviewStatus: "pending", // 家长自建题需要审核(二次确认)后进题池
      source: "parent",
      content: JSON.stringify({
        text: input.text,
        options: input.options,
        answerIndex: input.answerIndex,
        speakText: input.speakText ?? input.text,
        illustration: input.illustration,
      }),
    },
  })
  revalidatePath("/admin/questions")
}

export async function getKpOptions() {
  await requireParent()
  const subjects = await prisma.subject.findMany({
    orderBy: { sortOrder: "asc" },
    include: { points: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  })
  return subjects.map((s) => ({
    key: s.key,
    name: s.name,
    icon: s.icon,
    points: s.points.map((p) => ({ key: p.key, name: p.name, grade: p.grade })),
  }))
}
