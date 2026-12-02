"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageTransition } from "@/components/ui/PageTransition"
import { OpenMoji } from "@/components/ui/OpenMoji"
import { getGameLobby } from "@/lib/actions/games"
import type { LobbyGame } from "@/lib/game/types"

/**
 * 游戏大厅 — 读 GameModule 注册表动态渲染。
 * 新游戏上线 = 注册表加一行, 此页零改动。
 */

type LobbyEntry = LobbyGame & { recommended: boolean }

const INPUT_BADGE: Record<string, { label: string; icon: string }> = {
  touch: { label: "平板 / 手机", icon: "📱" },
  dpad: { label: "电视遥控器", icon: "📺" },
}

export default function GameLobbyPage() {
  const [games, setGames] = useState<LobbyEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getGameLobby()
      .then(setGames)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <PageTransition className="p-5">
        <h1 className="font-kids text-3xl text-candy-purple pt-4"><OpenMoji e="🎮" /> 游戏乐园</h1>
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 rounded-3xl bg-white/60 animate-pulse" />
          ))}
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition className="p-5 pb-24">
      <h1 className="font-kids text-3xl text-candy-purple pt-4"><OpenMoji e="🎮" /> 游戏乐园</h1>
      <p className="text-sm text-gray-500 mt-1">答题赚星星，星星抽盲盒！</p>

      {games.length === 0 ? (
        <div className="mt-10 text-center text-gray-400">
          <div className="text-6xl"><OpenMoji e="🎈" /></div>
          <p className="mt-4">还没有游戏，敬请期待～</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4">
          {games.map((game) => (
            <Link
              key={game.id}
              href={game.entryPath}
              className={`relative flex flex-col items-center justify-center rounded-3xl p-5 min-h-40 transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-candy-purple ${
                game.recommended ? "bg-gradient-to-br from-pink-100 to-purple-100 shadow-md" : "bg-white/80 shadow-sm"
              }`}
            >
              {game.recommended && (
                <span className="absolute top-2 right-2 text-xs bg-pink-400 text-white px-2 py-0.5 rounded-full">
                  推荐
                </span>
              )}
              <div className="text-5xl"><OpenMoji e={game.icon || "🎮"} /></div>
              <div className="font-kids text-lg text-gray-700 mt-3">{game.name}</div>
              <div className="flex gap-1 mt-2 flex-wrap justify-center">
                {game.input.map((mode) => (
                  <span key={mode} className="text-[10px] bg-purple-50 text-purple-500 px-1.5 py-0.5 rounded-full">
                    {INPUT_BADGE[mode]?.icon && <OpenMoji e={INPUT_BADGE[mode].icon} />} {INPUT_BADGE[mode]?.label}
                  </span>
                ))}
              </div>
              <div className="text-[10px] text-gray-400 mt-1">
                {game.minAge}-{game.maxAge} 岁
              </div>
            </Link>
          ))}
        </div>
      )}
    </PageTransition>
  )
}
