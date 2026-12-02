"use client"

/**
 * BlindBoxModal — 盲盒开箱弹窗
 * 晃动 → 爆开 → 展示道具, 按稀有度变色。
 */

import { useState } from "react"
import { OpenMoji } from "@/components/ui/OpenMoji"
import { ItemThumb } from "./WardrobePanel"
import type { BlindBoxResult } from "@/lib/game/types"

const RARITY_STYLE: Record<string, { bg: string; label: string; ring: string }> = {
  common: { bg: "from-gray-100 to-gray-200", label: "普通", ring: "#9CA3AF" },
  rare: { bg: "from-blue-100 to-blue-200", label: "稀有", ring: "#60A5FA" },
  epic: { bg: "from-purple-100 to-fuchsia-200", label: "史诗", ring: "#C084FC" },
  legendary: { bg: "from-amber-100 to-yellow-200", label: "传说", ring: "#FBBF24" },
}

export function BlindBoxModal({
  result,
  onClose,
}: {
  result: BlindBoxResult | null
  onClose: () => void
}) {
  const [opened, setOpened] = useState(false)

  // 每次 result 变化重置开箱动画
  const [lastResult, setLastResult] = useState<BlindBoxResult | null>(null)
  if (result !== lastResult) {
    setLastResult(result)
    setOpened(false)
    if (result?.ok) {
      const timer = setTimeout(() => setOpened(true), 1400)
      // 同步清理交给组件卸载; 弹窗生命周期短, 可接受
      void timer
    }
  }

  if (!result) return null

  const style = result.item ? RARITY_STYLE[result.item.rarity] ?? RARITY_STYLE.common : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        {!opened && result.ok ? (
          // 未开: 晃动的盒子
          <button
            onClick={() => setOpened(true)}
            className="text-9xl animate-bounce active:scale-90"
            aria-label="点击开盒"
          >
            <OpenMoji e="🎁" />
          </button>
        ) : (
          // 已开: 结果卡片
          <div className={`bg-gradient-to-br ${style?.bg ?? "from-white to-gray-100"} rounded-3xl p-8 w-72 text-center shadow-2xl ${result.ok ? "animate-[pop_0.4s_ease-out]" : ""}`}>
            {result.ok && result.item ? (
              <>
                <div className="text-sm font-bold" style={{ color: style?.ring }}>
                  <OpenMoji e="✨" /> {style?.label} <OpenMoji e="✨" />
                </div>
                <div className="w-24 h-28 mx-auto my-3">
                  <ItemThumb svgData={result.item.svgData} />
                </div>
                <div className="font-kids text-xl text-gray-800">{result.item.name}</div>
                <div className="text-xs text-gray-500 mt-1">{result.message}</div>
                <button
                  onClick={onClose}
                  className="mt-4 w-full py-2.5 rounded-full bg-purple-400 text-white font-bold active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
                >
                  收进衣柜！
                </button>
              </>
            ) : (
              <>
                <div className="text-6xl"><OpenMoji e={result.ok ? "🎊" : "🥺"} /></div>
                <div className="font-kids text-lg text-gray-700 mt-3">{result.message}</div>
                <button
                  onClick={onClose}
                  className="mt-4 w-full py-2.5 rounded-full bg-purple-400 text-white font-bold active:scale-95 focus-visible:ring-4 focus-visible:ring-purple-300"
                >
                  知道啦
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
