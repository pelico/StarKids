"use client"

/**
 * CharacterStage — 换装人物舞台
 *
 * 基础人形为内置 SVG, 服装/发型/配饰按 WardrobeItem.svgData 图层叠加。
 * svgData JSON 结构: { shapes: [{t:"path"|"circle"|"ellipse"|"rect"|"text", ...}] }
 * 坐标系统一 viewBox "0 0 200 300"。
 */

export type SvgShape = {
  t: "path" | "circle" | "ellipse" | "rect" | "text"
  d?: string
  cx?: number
  cy?: number
  r?: number
  rx?: number
  ry?: number
  x?: number
  y?: number
  w?: number
  h?: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  strokeLinecap?: string
  fontSize?: number
  text?: string
  opacity?: number
}

export type SvgItemData = { shapes: SvgShape[] }

/** 基础人形 (z=0, 永远在最底层) */
const BODY_SHAPES: SvgShape[] = [
  // 腿
  { t: "rect", x: 78, y: 200, w: 18, h: 78, rx: 9, fill: "#FFE4D0" },
  { t: "rect", x: 104, y: 200, w: 18, h: 78, rx: 9, fill: "#FFE4D0" },
  // 脚
  { t: "ellipse", cx: 87, cy: 283, rx: 13, ry: 7, fill: "#FFE4D0" },
  { t: "ellipse", cx: 113, cy: 283, rx: 13, ry: 7, fill: "#FFE4D0" },
  // 身体 (内衬)
  { t: "path", d: "M80 115 Q100 108 120 115 L124 205 Q100 212 76 205 Z", fill: "#FFF3E6" },
  // 手臂
  { t: "rect", x: 62, y: 120, w: 14, h: 62, rx: 7, fill: "#FFE4D0" },
  { t: "rect", x: 124, y: 120, w: 14, h: 62, rx: 7, fill: "#FFE4D0" },
  // 脖子
  { t: "rect", x: 92, y: 98, w: 16, h: 18, rx: 6, fill: "#FFE4D0" },
  // 头
  { t: "circle", cx: 100, cy: 62, r: 38, fill: "#FFE4D0" },
  // 表情
  { t: "circle", cx: 86, cy: 58, r: 4, fill: "#5A4038" },
  { t: "circle", cx: 114, cy: 58, r: 4, fill: "#5A4038" },
  { t: "path", d: "M90 72 Q100 80 110 72", fill: "none", stroke: "#E08B7A", strokeWidth: 3, strokeLinecap: "round" },
  { t: "circle", cx: 76, cy: 70, r: 6, fill: "#FFC5B8", opacity: 0.6 },
  { t: "circle", cx: 124, cy: 70, r: 6, fill: "#FFC5B8", opacity: 0.6 },
]

/** 默认短发 (免费, 让孩子一开始就有头发) */
const DEFAULT_HAIR: SvgShape[] = [
  { t: "path", d: "M62 60 Q62 18 100 16 Q138 18 138 60 Q138 40 118 34 Q104 30 88 34 Q66 40 62 60 Z", fill: "#6B4A35" },
]

function renderShapes(shapes: SvgShape[], keyPrefix: string) {
  return shapes.map((s, i) => {
    const key = `${keyPrefix}-${i}`
    if (s.t === "path")
      return <path key={key} d={s.d} fill={s.fill} stroke={s.stroke} strokeWidth={s.strokeWidth} strokeLinecap="round" opacity={s.opacity} />
    if (s.t === "circle")
      return <circle key={key} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.opacity} />
    if (s.t === "ellipse")
      return <ellipse key={key} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={s.fill} opacity={s.opacity} />
    if (s.t === "rect")
      return <rect key={key} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={s.fill} opacity={s.opacity} />
    if (s.t === "text")
      return (
        <text key={key} x={s.x} y={s.y} fontSize={s.fontSize} fill={s.fill} textAnchor="middle">
          {s.text}
        </text>
      )
    return null
  })
}

export function CharacterStage({ equippedItems }: { equippedItems: { svgData: string; zIndex: number; category: string }[] }) {
  const layers: { shapes: SvgShape[]; z: number }[] = [
    { shapes: BODY_SHAPES, z: 0 },
    { shapes: DEFAULT_HAIR, z: 4 }, // 底层头发在身体后
  ]

  for (const item of equippedItems) {
    try {
      const data = JSON.parse(item.svgData) as SvgItemData
      layers.push({ shapes: data.shapes, z: item.zIndex })
    } catch {
      // svgData 解析失败跳过, 不影响其他图层
    }
  }

  // 前景头发 (z>4 的 hair 画在最上面) — 按 zIndex 稳定排序
  layers.sort((a, b) => a.z - b.z)

  return (
    <svg viewBox="0 0 200 300" className="w-full max-w-56 drop-shadow-sm" aria-label="换装人物">
      {layers.map((layer, li) => (
        <g key={li}>{renderShapes(layer.shapes, `l${li}`)}</g>
      ))}
    </svg>
  )
}
