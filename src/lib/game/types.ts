"use client"

/**
 * GameSDK 类型定义 — 游戏平台统一接口
 *
 * 所有游戏通过这些类型与平台交互。字段即终版契约：
 * 后续升级只增不改，游戏代码无需跟随重构。
 */

/** 游戏输入能力 */
export type GameInputMode = "touch" | "dpad"

/** 大厅中的游戏条目 */
export type LobbyGame = {
  id: string
  name: string
  description: string | null
  icon: string | null
  category: string
  input: GameInputMode[]
  minAge: number
  maxAge: number
  entryPath: string
}

/** 题目内容 (content JSON 的运行时结构) */
export type QuestionContent = {
  text: string
  options: string[]
  speakText?: string
  /** 简易图示: "🍎🍎+🍎" 用 emoji 表达式 */
  illustration?: string
}

/** 下发到前端的题目 (已剥离答案) */
export type QuizQuestion = {
  id: string
  knowledgeTag: string
  difficulty: number
  content: QuestionContent
}

/** 答题上报 */
export type AnswerReport = {
  sessionId: string
  questionId: string
  /** 前端提交所选项 index, 正误由服务端判定 */
  selectedIndex: number
  timeSpentMs: number
  usedHint?: boolean
}

/** 答题结果 */
export type AnswerResult = {
  isCorrect: boolean
  correctIndex: number
  starsEarned: number
  /** 连对次数 (用于前端小激励动画) */
  streak: number
  /** 学习引擎: 该知识点熟练度变化 (接口预埋, Phase 1 起返回) */
  mastery?: {
    /** 答题前状态 */
    statusBefore: "learning" | "consolidating" | "mastered"
    /** 答题后状态 */
    statusAfter: "learning" | "consolidating" | "mastered"
    before: number
    after: number
  }
}

/** 换装道具 */
export type WardrobeItemDTO = {
  id: string
  name: string
  category: string
  rarity: string
  price: number
  svgData: string
  zIndex: number
  owned: boolean
}

/** 穿着状态: category -> itemId */
export type EquippedMap = Record<string, string>

/** 盲盒开启结果 */
export type BlindBoxResult = {
  ok: boolean
  item: WardrobeItemDTO | null
  /** 重复道具返还的星星数 (0 = 无) */
  refundStars: number
  message: string
}
