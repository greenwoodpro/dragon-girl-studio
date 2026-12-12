import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import '@fontsource-variable/noto-sans-sc'
import './globals.css'

const geist = Geist({subsets:['latin'], variable:'--type-geist'})
export const metadata: Metadata = {
  title: 'GPT 龙娘 · 3D 角色展示',
  description: '旋转查看依据三视图重建的 GPT 龙娘，组合 11 段动作与 16 套表情，阅读制作手记，下载 GLB 模型、离线交互成品和全部工程文件。',
  icons: { icon: '/knot.svg' },
}
export const viewport: Viewport = { colorScheme:'light', themeColor:'#efecff', width:'device-width', initialScale:1 }

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" className={`bg-background ${geist.variable}`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
