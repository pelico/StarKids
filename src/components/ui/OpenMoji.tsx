"use client"

/**
 * OpenMoji — 统一图标组件
 *
 * 将 emoji 字符渲染为 OpenMoji 精修 SVG（OpenMoji Project, CC BY-SA 4.0）。
 * 映射表: src/lib/openmoji-map.json (emoji → 图标文件名)
 * 未命中映射的 emoji 自动回退为系统字体渲染, 不影响显示。
 *
 * 尺寸策略: SVG 以 1em 宽高内联, 随容器字号缩放, 与文字基线近似对齐。
 */
import map from "@/lib/openmoji-map.json"

const M = map as Record<string, string>

export function OpenMoji({
  e,
  className = "",
  fallback,
}: {
  e: string
  className?: string
  fallback?: string
}) {
  const file = M[e]
  if (!file) return <span className={className}>{fallback ?? e}</span>
  return (
    <img
      src={`/icons/openmoji/${file}.svg`}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`inline-block w-[1em] h-[1em] align-[-0.12em] ${className}`}
    />
  )
}
