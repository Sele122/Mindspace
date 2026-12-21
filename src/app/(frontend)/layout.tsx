import React from 'react'
import type { Metadata } from 'next'
import PwaRegistration from '@/components/PwaRegistration'
import './styles.css'

const title = 'Mindspace'
const description =
  'Capture, organize, connect, and rediscover your ideas with a calm personal knowledge space for thoughtful writing, fast search, and AI-assisted insights.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title,
  description,
  icons: {
    icon: '/mindspace-192.png',
    apple: '/mindspace-180.png',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title,
  },
  openGraph: {
    title,
    description,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen bg-white text-zinc-950 antialiased">
        <div id="root" tabIndex={-1}>
          <PwaRegistration />
          {children}
        </div>
      </body>
    </html>
  )
}
