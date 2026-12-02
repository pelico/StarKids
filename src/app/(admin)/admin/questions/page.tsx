"use client"

/**
 * /admin/questions — 题库管理 (家长端)
 * 查看全部题目 · 审核 (approved/pending) · 启停 · 新增 · 删除
 * 筛选: 科目 / 知识点 / 审核状态 / 关键词
 */

import { useState, useEffect, useCallback, useTransition } from "react"
import { getQuestionBank, setQuestionReview, toggleQuestionActive, deleteQuestion, createQuestion, getKpOptions } from "@/lib/actions/learning"
import { cn } from "@/lib/utils"

type QuestionRow = {
  id: string
  text: string
  options: string[]
  answerIndex: number
  knowledgeTag: string
  kpName: string
  subjectName: string | null
  difficulty: number
  isActive: boolean
  reviewStatus: string
  source: string
  createdAt: string
}

type KpOption = { key: string; name: string; icon: string; points: { key: string; name: string; grade: number | null }[] }

export default function AdminQuestionsPage() {
  const [rows, setRows] = useState<QuestionRow[]>([])
  const [subjects, setSubjects] = useState<KpOption[]>([])
  const [subject, setSubject] = useState("all")
  const [kp, setKp] = useState("")
  const [review, setReview] = useState<"all" | "approved" | "pending">("all")
  const [keyword, setKeyword] = useState("")
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [pending, startTransition] = useTransition()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getQuestionBank({
        subjectKey: subject === "all" ? undefined : subject,
        kpKey: kp || undefined,
        review,
        keyword: keyword || undefined,
      })
      setRows(data)
    } finally {
      setLoading(false)
    }
  }, [subject, kp, review, keyword])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    getKpOptions().then(setSubjects).catch(() => {})
  }, [])

  function act(fn: () => Promise<unknown>) {
    startTransition(async () => {
      await fn()
      await load()
    })
  }

  const kpList = subject === "all" ? [] : subjects.find((s) => s.key === subject)?.points ?? []

  return (
    <div className="p-6 space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-warm-800">📚 题库管理</h1>
          <p className="text-sm text-warm-400 mt-1">查看、审核、启停题目 · 未审核/停用的题不会下发给孩子</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="px-4 py-2 rounded-xl bg-candy-purple text-white text-sm font-semibold hover:brightness-110"
        >
          {showCreate ? "收起新增" : "＋ 新增题目"}
        </button>
      </header>

      {showCreate && <CreateForm subjects={subjects} onDone={() => { setShowCreate(false); load() }} />}

      {/* 筛选栏 */}
      <div className="flex flex-wrap gap-2 items-center bg-white rounded-card p-3 shadow-soft">
        <select value={subject} onChange={(e) => { setSubject(e.target.value); setKp("") }} className="input-base text-sm">
          <option value="all">全部科目</option>
          {subjects.map((s) => <option key={s.key} value={s.key}>{s.icon} {s.name}</option>)}
        </select>
        {kpList.length > 0 && (
          <select value={kp} onChange={(e) => setKp(e.target.value)} className="input-base text-sm">
            <option value="">全部知识点</option>
            {kpList.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
          </select>
        )}
        <select value={review} onChange={(e) => setReview(e.target.value as typeof review)} className="input-base text-sm">
          <option value="all">全部状态</option>
          <option value="approved">已通过</option>
          <option value="pending">待审核</option>
        </select>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索题目关键词…"
          className="input-base text-sm flex-1 min-w-[160px]"
        />
        <span className="text-xs text-warm-400 whitespace-nowrap">{loading ? "加载中…" : `${rows.length} 题`}</span>
      </div>

      {/* 题目列表 */}
      <div className="space-y-3">
        {rows.map((q) => (
          <div key={q.id} className={cn(
            "bg-white rounded-card shadow-soft p-4",
            !q.isActive && "opacity-50",
            q.reviewStatus === "pending" && "ring-1 ring-amber-300"
          )}>
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs bg-warm-50 text-warm-600 rounded-full px-2 py-0.5">{q.subjectName ?? "未分类"} · {q.kpName}</span>
                  <span className="text-xs text-warm-400">难度 {q.difficulty}</span>
                  <span className={cn(
                    "text-xs rounded-full px-2 py-0.5",
                    q.reviewStatus === "approved" ? "bg-green-50 text-candy-green" : "bg-amber-50 text-candy-orange"
                  )}>
                    {q.reviewStatus === "approved" ? "✓ 已通过" : "⏳ 待审核"}
                  </span>
                  <span className="text-xs text-warm-300">{q.source === "seed" ? "内置" : q.source === "parent" ? "家长自建" : "导入"}</span>
                </div>
                <p className="font-semibold text-warm-800 mt-2">{q.text}</p>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {q.options.map((o, i) => (
                    <span
                      key={i}
                      className={cn(
                        "text-sm rounded-xl px-3 py-1 border",
                        i === q.answerIndex
                          ? "border-candy-green bg-green-50 text-candy-green font-bold"
                          : "border-warm-100 text-warm-500"
                      )}
                    >
                      {o}{i === q.answerIndex && " ✓"}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                {q.reviewStatus === "pending" && (
                  <button
                    onClick={() => act(() => setQuestionReview(q.id, "approved"))}
                    disabled={pending}
                    className="px-3 py-1.5 rounded-xl bg-candy-green text-white text-xs font-semibold hover:brightness-110"
                  >
                    通过审核
                  </button>
                )}
                <button
                  onClick={() => act(() => toggleQuestionActive(q.id))}
                  disabled={pending}
                  className="px-3 py-1.5 rounded-xl bg-warm-50 text-warm-600 text-xs font-semibold hover:bg-warm-100"
                >
                  {q.isActive ? "停用" : "启用"}
                </button>
                {q.source !== "seed" && (
                  <button
                    onClick={() => { if (confirm("确定删除该题目？")) act(() => deleteQuestion(q.id)) }}
                    disabled={pending}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-500 text-xs font-semibold hover:bg-red-100"
                  >
                    删除
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {!loading && rows.length === 0 && (
          <div className="text-center text-warm-400 py-12 bg-white rounded-card shadow-soft">
            没有符合条件的题目
          </div>
        )}
      </div>
    </div>
  )
}

// ── 新增题目表单 ─────────────────────────────────────────────────────────

function CreateForm({ subjects, onDone }: { subjects: KpOption[]; onDone: () => void }) {
  const [kpKey, setKpKey] = useState(subjects[0]?.points[0]?.key ?? "")
  const [text, setText] = useState("")
  const [options, setOptions] = useState(["", "", "", ""])
  const [answerIndex, setAnswerIndex] = useState(0)
  const [difficulty, setDifficulty] = useState(2)
  const [error, setError] = useState("")
  const [submitting, startTransition] = useTransition()

  const subjectOf = (key: string) => subjects.find((s) => s.points.some((p) => p.key === key))

  function submit() {
    setError("")
    const opts = options.map((o) => o.trim()).filter(Boolean)
    if (!kpKey || !text.trim() || opts.length < 2 || answerIndex >= opts.length) {
      setError("请填写完整：知识点、题干、至少 2 个选项，并勾选正确答案")
      return
    }
    startTransition(async () => {
      try {
        await createQuestion({ kpKey, text: text.trim(), options: opts, answerIndex, difficulty })
        onDone()
      } catch (e) {
        setError(e instanceof Error ? e.message : "保存失败")
      }
    })
  }

  return (
    <div className="bg-white rounded-card shadow-soft p-5 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          <span className="text-warm-500 block mb-1">知识点</span>
          <select value={kpKey} onChange={(e) => setKpKey(e.target.value)} className="input-base text-sm w-full">
            {subjects.map((s) => (
              <optgroup key={s.key} label={`${s.icon} ${s.name}`}>
                {s.points.map((p) => <option key={p.key} value={p.key}>{p.name}{p.grade ? ` (建议${p.grade}岁+)` : ""}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-warm-500 block mb-1">难度 (1-5)</span>
          <select value={difficulty} onChange={(e) => setDifficulty(+e.target.value)} className="input-base text-sm w-full">
            {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
      </div>

      <label className="text-sm block">
        <span className="text-warm-500 block mb-1">题干</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="例如：数一数，有几只小鸭子？" className="input-base text-sm w-full" />
      </label>

      <div>
        <span className="text-warm-500 text-sm block mb-1">选项（点选正确答案）</span>
        <div className="grid grid-cols-2 gap-2">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="answer"
                checked={answerIndex === i}
                onChange={() => setAnswerIndex(i)}
                className="accent-candy-green"
                aria-label={`设为正确答案 ${i + 1}`}
              />
              <input
                value={o}
                onChange={(e) => setOptions((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                placeholder={`选项 ${i + 1}`}
                className="input-base text-sm flex-1"
              />
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-2 justify-end">
        <span className="text-xs text-warm-400 self-center">保存后为「待审核」，通过后才会下发给孩子</span>
        <button onClick={submit} disabled={submitting} className="px-5 py-2 rounded-xl bg-candy-purple text-white text-sm font-semibold disabled:opacity-50">
          {submitting ? "保存中…" : "保存题目"}
        </button>
      </div>
    </div>
  )
}
