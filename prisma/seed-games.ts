/**
 * 游戏平台种子数据
 *
 * 运行: npm run db:seed:games
 * 包含: dress-up-quiz 游戏注册 + 换装服装目录 (SVG) + 分龄题库
 *
 * 幂等: 按 GAME_ID 整体重建 (会清除该游戏的游玩记录, 仅用于开发期种子)
 */

import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

const adapter = new PrismaBetterSqlite3({ url: "file:./dev.db" })
const prisma = new PrismaClient({ adapter })

const GAME_ID = 'dress-up-quiz'

// ─────────────────────────────────────────────────────────────────────────────
//  服装 SVG 数据 (viewBox 0 0 200 300, 与基础人形对齐)
//  人形参考: 头 (100,62) r38 | 身体 108-205 | 腿 200-278 | 脚 y283
// ─────────────────────────────────────────────────────────────────────────────

const svg = (shapes: object[]) => JSON.stringify({ shapes })

const WARDROBE_ITEMS = [
  // ── 发型 (z=35, 覆盖默认短发) ──
  {
    name: '双马尾', category: 'hair', rarity: 'common', price: 0, zIndex: 35, sortOrder: 1,
    svgData: svg([
      { t: 'path', d: 'M62 55 Q60 20 100 16 Q140 20 138 55 Q130 36 100 33 Q70 36 62 55 Z', fill: '#8B5E3C' },
      { t: 'path', d: 'M58 42 Q38 70 46 118 Q54 124 62 116 Q52 80 64 50 Z', fill: '#8B5E3C' },
      { t: 'path', d: 'M142 42 Q162 70 154 118 Q146 124 138 116 Q148 80 136 50 Z', fill: '#8B5E3C' },
      { t: 'circle', cx: 56, cy: 118, r: 6, fill: '#E86A92' },
      { t: 'circle', cx: 144, cy: 118, r: 6, fill: '#E86A92' },
    ]),
  },
  {
    name: '丸子头', category: 'hair', rarity: 'rare', price: 15, zIndex: 35, sortOrder: 2,
    svgData: svg([
      { t: 'path', d: 'M62 55 Q60 20 100 16 Q140 20 138 55 Q130 36 100 33 Q70 36 62 55 Z', fill: '#4A3B2E' },
      { t: 'circle', cx: 100, cy: 14, r: 15, fill: '#4A3B2E' },
      { t: 'circle', cx: 100, cy: 14, r: 15, fill: 'none', stroke: '#F4C542', strokeWidth: 2 },
    ]),
  },
  {
    name: '公主金发', category: 'hair', rarity: 'epic', price: 25, zIndex: 35, sortOrder: 3,
    svgData: svg([
      { t: 'path', d: 'M62 58 Q58 18 100 14 Q142 18 138 58 Q132 34 100 32 Q68 34 62 58 Z', fill: '#F4C542' },
      { t: 'path', d: 'M58 45 Q40 85 44 150 Q52 158 60 150 Q50 100 62 52 Z', fill: '#F4C542' },
      { t: 'path', d: 'M142 45 Q160 85 156 150 Q148 158 140 150 Q150 100 138 52 Z', fill: '#F4C542' },
      { t: 'path', d: 'M62 58 Q100 44 138 58 Q138 50 100 40 Q62 50 62 58 Z', fill: '#F7D774' },
    ]),
  },

  // ── 裙子 (z=20) ──
  {
    name: '草莓裙', category: 'dress', rarity: 'common', price: 0, zIndex: 20, sortOrder: 1,
    svgData: svg([
      { t: 'path', d: 'M78 110 Q100 103 122 110 L134 196 Q100 208 66 196 Z', fill: '#FF6B81' },
      { t: 'path', d: 'M80 110 L88 96 L96 108 M120 110 L112 96 L104 108', fill: 'none', stroke: '#FF6B81', strokeWidth: 6 },
      { t: 'circle', cx: 88, cy: 140, r: 5, fill: '#FFE3E8' },
      { t: 'circle', cx: 108, cy: 150, r: 5, fill: '#FFE3E8' },
      { t: 'circle', cx: 98, cy: 172, r: 5, fill: '#FFE3E8' },
      { t: 'circle', cx: 80, cy: 165, r: 5, fill: '#FFE3E8' },
      { t: 'circle', cx: 118, cy: 178, r: 5, fill: '#FFE3E8' },
    ]),
  },
  {
    name: '水手蓝裙', category: 'dress', rarity: 'common', price: 8, zIndex: 20, sortOrder: 2,
    svgData: svg([
      { t: 'path', d: 'M78 110 Q100 103 122 110 L130 198 Q100 208 70 198 Z', fill: '#5B9BD5' },
      { t: 'path', d: 'M80 112 L100 130 L120 112 Q100 120 80 112 Z', fill: '#FFFFFF' },
      { t: 'rect', x: 66, y: 186, w: 68, h: 8, rx: 4, fill: '#2E5E8C' },
    ]),
  },
  {
    name: '公主纱裙', category: 'dress', rarity: 'rare', price: 15, zIndex: 20, sortOrder: 3,
    svgData: svg([
      { t: 'path', d: 'M78 108 Q100 101 122 108 L126 160 Q100 166 74 160 Z', fill: '#F9C5D5' },
      { t: 'path', d: 'M70 155 Q100 147 130 155 L142 215 Q100 228 58 215 Z', fill: '#FBD8E4', opacity: 0.85 },
      { t: 'path', d: 'M62 200 Q100 192 138 200 L146 240 Q100 254 54 240 Z', fill: '#FCE7F0', opacity: 0.8 },
      { t: 'circle', cx: 85, cy: 190, r: 3, fill: '#FFFFFF' },
      { t: 'circle', cx: 115, cy: 210, r: 3, fill: '#FFFFFF' },
      { t: 'circle', cx: 100, cy: 230, r: 3, fill: '#FFFFFF' },
    ]),
  },
  {
    name: '太空服', category: 'dress', rarity: 'epic', price: 20, zIndex: 20, sortOrder: 4,
    svgData: svg([
      { t: 'path', d: 'M76 110 Q100 102 124 110 L130 200 Q100 210 70 200 Z', fill: '#F5F5F5' },
      { t: 'rect', x: 84, y: 130, w: 32, h: 22, rx: 4, fill: '#FF9F43' },
      { t: 'rect', x: 88, y: 134, w: 24, h: 14, rx: 2, fill: '#74B9FF' },
      { t: 'rect', x: 60, y: 118, w: 16, h: 58, rx: 8, fill: '#E8E8E8' },
      { t: 'rect', x: 124, y: 118, w: 16, h: 58, rx: 8, fill: '#E8E8E8' },
      { t: 'rect', x: 72, y: 192, w: 56, h: 8, rx: 4, fill: '#FF9F43' },
    ]),
  },
  {
    name: '星空长裙', category: 'dress', rarity: 'legendary', price: 30, zIndex: 20, sortOrder: 5,
    svgData: svg([
      { t: 'path', d: 'M78 108 Q100 101 122 108 L138 250 Q100 262 62 250 Z', fill: '#2C3E7B' },
      { t: 'path', d: 'M80 110 Q100 118 120 110 Q100 126 80 110 Z', fill: '#4A5BA6' },
      { t: 'path', d: 'M95 140 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z', fill: '#F4D03F' },
      { t: 'path', d: 'M112 165 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z', fill: '#F4D03F' },
      { t: 'path', d: 'M88 195 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z', fill: '#F4D03F' },
      { t: 'circle', cx: 118, cy: 140, r: 3, fill: '#FFFFFF' },
      { t: 'circle', cx: 80, cy: 175, r: 3, fill: '#FFFFFF' },
      { t: 'circle', cx: 130, cy: 200, r: 3, fill: '#FFFFFF' },
    ]),
  },

  // ── 鞋子 (z=25) ──
  {
    name: '红皮鞋', category: 'shoes', rarity: 'common', price: 0, zIndex: 25, sortOrder: 1,
    svgData: svg([
      { t: 'ellipse', cx: 87, cy: 284, rx: 14, ry: 8, fill: '#E05A5A' },
      { t: 'ellipse', cx: 113, cy: 284, rx: 14, ry: 8, fill: '#E05A5A' },
      { t: 'rect', x: 76, y: 272, w: 22, h: 5, rx: 2, fill: '#C04848' },
      { t: 'rect', x: 102, y: 272, w: 22, h: 5, rx: 2, fill: '#C04848' },
    ]),
  },
  {
    name: '运动鞋', category: 'shoes', rarity: 'common', price: 6, zIndex: 25, sortOrder: 2,
    svgData: svg([
      { t: 'rect', x: 72, y: 274, w: 30, h: 14, rx: 7, fill: '#FFFFFF' },
      { t: 'rect', x: 98, y: 274, w: 30, h: 14, rx: 7, fill: '#FFFFFF' },
      { t: 'rect', x: 72, y: 284, w: 30, h: 5, rx: 2, fill: '#74B9FF' },
      { t: 'rect', x: 98, y: 284, w: 30, h: 5, rx: 2, fill: '#74B9FF' },
    ]),
  },
  {
    name: '水晶鞋', category: 'shoes', rarity: 'rare', price: 10, zIndex: 25, sortOrder: 3,
    svgData: svg([
      { t: 'ellipse', cx: 87, cy: 284, rx: 14, ry: 8, fill: '#A8D8F0' },
      { t: 'ellipse', cx: 113, cy: 284, rx: 14, ry: 8, fill: '#A8D8F0' },
      { t: 'circle', cx: 87, cy: 276, r: 3, fill: '#FFFFFF' },
      { t: 'circle', cx: 113, cy: 276, r: 3, fill: '#FFFFFF' },
    ]),
  },

  // ── 配饰 (z=40) ──
  {
    name: '蝴蝶结', category: 'accessory', rarity: 'common', price: 0, zIndex: 40, sortOrder: 1,
    svgData: svg([
      { t: 'path', d: 'M130 30 Q118 22 118 34 Q118 44 130 38 Q132 34 130 30 Z', fill: '#FF6B81' },
      { t: 'path', d: 'M140 30 Q152 22 152 34 Q152 44 140 38 Q138 34 140 30 Z', fill: '#FF6B81' },
      { t: 'circle', cx: 135, cy: 34, r: 5, fill: '#E0475F' },
    ]),
  },
  {
    name: '魔法棒', category: 'accessory', rarity: 'rare', price: 12, zIndex: 40, sortOrder: 2,
    svgData: svg([
      { t: 'rect', x: 138, y: 175, w: 5, h: 40, rx: 2, fill: '#C9A227' },
      { t: 'path', d: 'M141 168 l4 9 9 1 -6 7 1 10 -8 -5 -8 5 1 -10 -6 -7 9 -1 Z', fill: '#F4D03F' },
    ]),
  },
  {
    name: '小皇冠', category: 'accessory', rarity: 'legendary', price: 30, zIndex: 40, sortOrder: 3,
    svgData: svg([
      { t: 'path', d: 'M72 30 L80 12 L90 26 L100 8 L110 26 L120 12 L128 30 Z', fill: '#F4C542' },
      { t: 'circle', cx: 100, cy: 22, r: 4, fill: '#E86A92' },
      { t: 'circle', cx: 80, cy: 26, r: 3, fill: '#74B9FF' },
      { t: 'circle', cx: 120, cy: 26, r: 3, fill: '#74B9FF' },
    ]),
  },
]

// ─────────────────────────────────────────────────────────────────────────────
//  题库 (knowledgeTag 细粒度标签 — 自适应出题与难点诊断的数据基础)
// ─────────────────────────────────────────────────────────────────────────────

type SeedQuestion = {
  knowledgeTag: string
  difficulty: number
  text: string
  options: string[]
  answerIndex: number
  speakText?: string
  illustration?: string
}

/**
 * 确定性洗牌: 以题干为随机源 (FNV-1a + mulberry32), 每次播种结果一致。
 * 防止正确答案位置固定 (原题库 16/25 题答案都在第 2 位, 孩子选两轮就能摸出规律)。
 */
function shuffleOptions(q: SeedQuestion): SeedQuestion {
  let h = 2166136261
  for (let i = 0; i < q.text.length; i++) {
    h ^= q.text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), h | 1)
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61)
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296
  }
  const idx = q.options.map((_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return {
    ...q,
    options: idx.map((i) => q.options[i]),
    answerIndex: idx.indexOf(q.answerIndex),
  }
}

// ── 认知 (3-5岁) ──
const QUESTIONS: SeedQuestion[] = [
  { knowledgeTag: 'cognition:colors', difficulty: 1, text: '下面哪个是红色呀？', options: ['🍌', '🍎', '🥒', '🔵'], answerIndex: 1, speakText: '下面哪个是红色呀？' },
  { knowledgeTag: 'cognition:colors', difficulty: 1, text: '下面哪个是黄色呀？', options: ['🌻', '🍇', '🐢', '☁️'], answerIndex: 0, speakText: '下面哪个是黄色呀？' },
  { knowledgeTag: 'cognition:colors', difficulty: 1, text: '天空是什么颜色的？', options: ['绿色', '红色', '蓝色', '粉色'], answerIndex: 2, speakText: '天空是什么颜色的？' },
  { knowledgeTag: 'cognition:shapes', difficulty: 1, text: '下面哪个是圆形呀？', options: ['🔺', '🟦', '⚪', '⭐'], answerIndex: 2, speakText: '下面哪个是圆形呀？' },
  { knowledgeTag: 'cognition:shapes', difficulty: 2, text: '下面哪个是三角形呀？', options: ['🔺', '🟢', '🟧', '❤️'], answerIndex: 0, speakText: '下面哪个是三角形呀？' },
  { knowledgeTag: 'math:counting-10', difficulty: 1, text: '数一数，有几只小鸭子？', options: ['2', '3', '4', '5'], answerIndex: 2, illustration: '🦆🦆🦆🦆', speakText: '数一数，有几只小鸭子？' },
  { knowledgeTag: 'math:counting-10', difficulty: 2, text: '数一数，有几颗星星？', options: ['4', '5', '6', '7'], answerIndex: 1, illustration: '⭐⭐⭐⭐⭐', speakText: '数一数，有几颗星星？' },
  { knowledgeTag: 'cognition:animals', difficulty: 1, text: '小猫喵喵叫，谁是小猫呀？', options: ['🐶', '🐱', '🐭', '🐰'], answerIndex: 1, speakText: '小猫喵喵叫，谁是小猫呀？' },
  { knowledgeTag: 'cognition:animals', difficulty: 1, text: '哪个动物有长长的鼻子？', options: ['🐘', '🦁', '🐻', '🐼'], answerIndex: 0, speakText: '哪个动物有长长的鼻子？' },

  // ── 20以内加法 (5-7岁) ──
  { knowledgeTag: 'math:addition-within-20', difficulty: 2, text: '3 + 2 = ?', options: ['4', '5', '6', '7'], answerIndex: 1, illustration: '🍎🍎🍎 + 🍎🍎', speakText: '三加二等于几？' },
  { knowledgeTag: 'math:addition-within-20', difficulty: 2, text: '6 + 4 = ?', options: ['9', '10', '11', '12'], answerIndex: 1, speakText: '六加四等于几？' },
  { knowledgeTag: 'math:addition-within-20', difficulty: 3, text: '8 + 5 = ?', options: ['12', '13', '14', '15'], answerIndex: 1, speakText: '八加五等于几？' },
  { knowledgeTag: 'math:addition-within-20', difficulty: 3, text: '9 + 7 = ?', options: ['15', '16', '17', '18'], answerIndex: 1, speakText: '九加七等于几？' },
  { knowledgeTag: 'math:addition-within-20', difficulty: 4, text: '11 + 5 = ?', options: ['15', '16', '17', '18'], answerIndex: 1, speakText: '十一加五等于几？' },
  { knowledgeTag: 'math:addition-within-20', difficulty: 3, text: '7 + 8 = ?', options: ['14', '15', '16', '17'], answerIndex: 1, speakText: '七加八等于几？' },

  // ── 20以内减法 (5-7岁) ──
  { knowledgeTag: 'math:subtraction-within-20', difficulty: 2, text: '5 - 2 = ?', options: ['2', '3', '4', '5'], answerIndex: 1, illustration: '🍬🍬🍬🍬🍬', speakText: '五减二等于几？' },
  { knowledgeTag: 'math:subtraction-within-20', difficulty: 3, text: '12 - 3 = ?', options: ['8', '9', '10', '11'], answerIndex: 1, speakText: '十二减三等于几？' },
  { knowledgeTag: 'math:subtraction-within-20', difficulty: 3, text: '15 - 6 = ?', options: ['8', '9', '10', '11'], answerIndex: 1, speakText: '十五减六等于几？' },
  { knowledgeTag: 'math:subtraction-within-20', difficulty: 4, text: '14 - 8 = ?', options: ['5', '6', '7', '8'], answerIndex: 1, speakText: '十四减八等于几？' },
  { knowledgeTag: 'math:subtraction-within-20', difficulty: 4, text: '16 - 9 = ?', options: ['6', '7', '8', '9'], answerIndex: 1, speakText: '十六减九等于几？' },

  // ── 乘法口诀 (7-9岁) ──
  { knowledgeTag: 'math:multiplication-table', difficulty: 3, text: '3 × 4 = ?', options: ['10', '11', '12', '14'], answerIndex: 2, speakText: '三乘四等于几？' },
  { knowledgeTag: 'math:multiplication-table', difficulty: 3, text: '5 × 6 = ?', options: ['25', '28', '30', '32'], answerIndex: 2, speakText: '五乘六等于几？' },
  { knowledgeTag: 'math:multiplication-table', difficulty: 4, text: '7 × 8 = ?', options: ['54', '56', '58', '64'], answerIndex: 1, speakText: '七乘八等于几？' },
  { knowledgeTag: 'math:multiplication-table', difficulty: 4, text: '6 × 9 = ?', options: ['52', '54', '56', '58'], answerIndex: 1, speakText: '六乘九等于几？' },
  { knowledgeTag: 'math:multiplication-table', difficulty: 5, text: '8 × 8 = ?', options: ['56', '60', '64', '66'], answerIndex: 2, speakText: '八乘八等于几？' },
]

async function main() {
  console.log('🎮 开始播种游戏平台数据...')

  // 幂等: 整体重建该游戏 (级联清除 sessions/attempts/grants)
  await prisma.gameModule.deleteMany({ where: { id: GAME_ID } })
  await prisma.kidOutfitState.deleteMany({})

  // ── 1. 游戏注册 ──
  await prisma.gameModule.create({
    data: {
      id: GAME_ID,
      familyId: null, // 全局游戏
      name: '换装小课堂',
      description: '答题赚星星，星星抽盲盒，给小公主换新装！',
      icon: '👗',
      category: 'education',
      input: JSON.stringify(['touch', 'dpad']), // 4选1 答题天然支持遥控器
      minAge: 3,
      maxAge: 9,
      entryPath: '/kids/games/dress-up-quiz',
      status: 'ACTIVE',
      sortOrder: 1,
    },
  })
  console.log('   ✅ 游戏注册: 换装小课堂')

  // ── 2. 服装目录 ──
  for (const item of WARDROBE_ITEMS) {
    await prisma.wardrobeItem.create({
      data: { gameModuleId: GAME_ID, ...item },
    })
  }
  console.log(`   ✅ 服装目录: ${WARDROBE_ITEMS.length} 件`)

  // ── 3. 题库 ──
  // 题目挂知识点 (key = knowledgeTag, 由 seed.ts 学习体系部分先建好)
  const kpList = await prisma.knowledgePoint.findMany({ select: { id: true, key: true } })
  const kpByKey = new Map(kpList.map((k) => [k.key, k.id]))

  for (const raw of QUESTIONS) {
    const q = shuffleOptions(raw)
    await prisma.question.create({
      data: {
        gameModuleId: GAME_ID,
        kpId: kpByKey.get(q.knowledgeTag) ?? null,
        knowledgeTag: q.knowledgeTag,
        reviewStatus: 'approved',
        source: 'seed',
        difficulty: q.difficulty,
        content: JSON.stringify({
          text: q.text,
          options: q.options,
          answerIndex: q.answerIndex,
          speakText: q.speakText,
          illustration: q.illustration,
        }),
      },
    })
  }
  console.log(`   ✅ 题库: ${QUESTIONS.length} 道 (标签 ${new Set(QUESTIONS.map(q => q.knowledgeTag)).size} 类)`)

  console.log('🎮 游戏平台种子数据完成！')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
