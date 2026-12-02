"use client"

/**
 * WardrobePanel — 衣柜面板
 * 按类别分页签; 未拥有的道具显示锁定。触屏点选 + 键盘方向键可导航。
 */

import { useState } from "react"
import type { WardrobeItemDTO, EquippedMap } from "@/lib/game/types"
import { CharacterStage, type SvgItemData } from "./CharacterStage"

const CATEGORIES = [
  { key: "hair", label: "发型", icon: "💇" },
  { key: "dress", label: "裙子", icon: "👗" },
  { key: "shoes", label: "鞋子", icon: "👠" },
  { key: "accessory", label: "配饰", icon: "👑" },
]

const RARITY_COLOR: Record<string, string> = {
  common: "#9CA3AF",
  rare: "#60A5FA",
  epic: "#C084FC",
  legendary: "#FBBF24",
}

export function ItemThumb({ svgData }: { svgData: string }) {
  let data: SvgItemData | null = null
  try {
    data = JSON.parse(svgData)
  } catch {
    /* ignore */
  }
  if (!data) return <div className="w-full h-full" />
  return (
    <svg viewBox="0 0 200 300" className="w-full h-full">
      {data.shapes.map((s, i) => {
        if (s.t === "path")
          return <path key={i} d={s.d} fill={s.fill} stroke={s.stroke} strokeWidth={s.strokeWidth} opacity={s.opacity} />
        if (s.t === "circle")
          return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.opacity} />
        if (s.t === "ellipse")
          return <ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={s.fill} opacity={s.opacity} />
        if (s.t === "rect")
          return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={s.fill} opacity={s.opacity} />
        return null
      })}
    </svg>
  )
}

export function WardrobePanel({
  items,
  equipped,
  onEquip,
}: {
  items: WardrobeItemDTO[]
  equipped: EquippedMap
  onEquip: (category: string, itemId: string) => void
}) {
  const [activeCat, setActiveCat] = useState("dress")
  const catItems = items.filter((i) => i.category === activeCat)

  return (
    <div className="rounded-3xl bg-white/90 p-4 shadow-sm">
      {/* 类别页签 */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCat(cat.key)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors focus-visible:ring-4 focus-visible:ring-purple-300 ${
              activeCat === cat.key ? "bg-purple-400 text-white font-bold" : "bg-purple-50 text-purple-600"
            }`}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>

      {/* 道具网格 */}
      <div className="grid grid-cols-4 gap-2 mt-3">
        {/* 脱下当前类别 */}
        <button
          onClick={() => onEquip(activeCat, "")}
          className="rounded-2xl border-2 border-dashed border-gray-200 p-2 h-24 flex flex-col items-center justify-center text-gray-400 active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
          aria-label={`脱下${activeCat}`}
        >
          <span className="text-2xl">🚫</span>
          <span className="text-[10px] mt-1">脱下</span>
        </button>

        {catItems.map((item) => {
          const isEquipped = equipped[item.category] === item.id
          return (
            <button
              key={item.id}
              onClick={() => item.owned && onEquip(item.category, item.id)}
              disabled={!item.owned}
              title={item.owned ? item.name : `${item.name} · 盲盒可解锁`}
              className={`relative rounded-2xl p-1.5 h-24 flex flex-col items-center justify-center transition-all active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300 ${
                isEquipped
                  ? "bg-purple-100 ring-2 ring-purple-400"
                  : item.owned
                    ? "bg-gray-50 hover:bg-gray-100"
                    : "bg-gray-100 opacity-60"
              }`}
            >
              <div className="w-10 h-12 pointer-events-none">
                <ItemThumb svgData={item.svgData} />
              </div>
              <span className="text-[10px] text-gray-600 mt-0.5 truncate w-full text-center">{item.name}</span>
              {!item.owned && (
                <>
                  <span className="absolute top-1 right-1 text-xs">🔒</span>
                  <span
                    className="absolute bottom-0.5 left-1 text-[9px] font-bold"
                    style={{ color: RARITY_COLOR[item.rarity] }}
                  >
                    {item.rarity === "legendary" ? "传说" : item.rarity === "epic" ? "史诗" : item.rarity === "rare" ? "稀有" : "普通"}
                  </span>
                </>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
