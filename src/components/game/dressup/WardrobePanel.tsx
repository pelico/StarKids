"use client"

/**
 * WardrobePanel — 衣柜面板
 * 按类别分页签; 未拥有的道具显示锁定。触屏点选 + 键盘方向键可导航。
 */

import { useState } from "react"
import type { WardrobeItemDTO, EquippedMap } from "@/lib/game/types"
import { CharacterStage, type SvgItemData } from "./CharacterStage"
import { OpenMoji } from "@/components/ui/OpenMoji"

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
  onBuy,
}: {
  items: WardrobeItemDTO[]
  equipped: EquippedMap
  onEquip: (category: string, itemId: string) => void
  onBuy?: (item: WardrobeItemDTO) => Promise<{ ok: boolean; message: string }>
}) {
  const [activeCat, setActiveCat] = useState("dress")
  const [buying, setBuying] = useState<WardrobeItemDTO | null>(null)
  const [buyMsg, setBuyMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [purchasing, setPurchasing] = useState(false)
  const catItems = items.filter((i) => i.category === activeCat)

  async function confirmBuy() {
    if (!buying || !onBuy) return
    setPurchasing(true)
    try {
      const r = await onBuy(buying)
      setBuyMsg({ ok: r.ok, text: r.message })
      if (r.ok) setBuying(null)
    } catch (e) {
      setBuyMsg({ ok: false, text: e instanceof Error ? e.message : "购买失败，再试一次吧" })
    } finally {
      setPurchasing(false)
    }
  }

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
            <OpenMoji e={cat.icon} /> {cat.label}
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
          <span className="text-2xl"><OpenMoji e="🚫" /></span>
          <span className="text-[10px] mt-1">脱下</span>
        </button>

        {catItems.map((item) => {
          const isEquipped = equipped[item.category] === item.id
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.owned) onEquip(item.category, item.id)
                else if (onBuy) setBuying(item)
              }}
              title={item.owned ? item.name : `${item.name} · 点按用 ${item.price}⭐ 解锁`}
              className={`relative rounded-2xl p-1.5 h-24 flex flex-col items-center justify-center transition-all active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300 ${
                isEquipped
                  ? "bg-purple-100 ring-2 ring-purple-400"
                  : item.owned
                    ? "bg-gray-50 hover:bg-gray-100"
                    : "bg-gray-100 opacity-60 hover:opacity-80"
              }`}
            >
              <div className="w-10 h-12 pointer-events-none">
                <ItemThumb svgData={item.svgData} />
              </div>
              <span className="text-[10px] text-gray-600 mt-0.5 truncate w-full text-center">{item.name}</span>
              {!item.owned && (
                <>
                  <span
                    className="absolute top-1 right-1 flex items-center gap-0.5 bg-white/90 rounded-full px-1.5 py-0.5 shadow-sm text-[10px] font-bold text-amber-500"
                    title={`${item.price} 星星可解锁`}
                  >
                    🔒 {item.price}<OpenMoji e="⭐" />
                  </span>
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

      {/* 购买确认弹层 */}
      {buying && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6"
          onClick={() => !purchasing && setBuying(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-xs text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-20 mx-auto rounded-2xl bg-purple-50 p-1">
              <ItemThumb svgData={buying.svgData} />
            </div>
            <div className="font-kids text-lg mt-2">{buying.name}</div>
            <div
              className="text-xs font-bold mt-0.5"
              style={{ color: RARITY_COLOR[buying.rarity] }}
            >
              {buying.rarity === "legendary" ? "传说" : buying.rarity === "epic" ? "史诗" : buying.rarity === "rare" ? "稀有" : "普通"}
            </div>
            <div className="text-amber-500 font-bold text-xl mt-2">⭐ {buying.price}</div>
            <div className="text-sm text-gray-500 mt-1">确定用星星解锁这件装扮吗？</div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setBuying(null)}
                disabled={purchasing}
                className="flex-1 py-2.5 rounded-full bg-gray-100 text-gray-500 font-bold active:scale-95 disabled:opacity-50"
              >
                不了
              </button>
              <button
                onClick={confirmBuy}
                disabled={purchasing}
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 text-white font-bold active:scale-95 disabled:opacity-50"
              >
                {purchasing ? "解锁中…" : "解锁！"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 购买结果提示 */}
      {buyMsg && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full text-sm font-bold shadow-lg ${
            buyMsg.ok ? "bg-green-500 text-white" : "bg-red-500 text-white"
          }`}
          role="status"
        >
          {buyMsg.text}
        </div>
      )}
    </div>
  )
}
