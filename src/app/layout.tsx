import type { Metadata } from "next"
import "./globals.css"
import { ToastProvider } from "@/components/ui/ToastProvider"

// 字体策略: 不再使用 next/font/google (构建期需访问 Google Fonts, 国内/Docker 构建不可靠)。
// globals.css @theme 已定义系统字体回退链:
//   儿童: "ZCOOL KuaiLe" → "Noto Sans SC" → sans-serif
//   家长: "Noto Sans SC" → sans-serif
// 若需 ZCOOL KuaiLe 手写风字体, 可后续用 next/font/local 引入自托管字体文件。

export const metadata: Metadata = {
  title: "StarKids - 小朋友奖励乐园",
  description: "用游戏化的方式，让好习惯自然生长",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body className="font-parent text-warm-700 bg-warm-50 antialiased">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}
