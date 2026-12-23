'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'

const Entry = dynamic(() => import('@/components/Entry'), {
  ssr: false,
  loading: () => (
    <div className="app grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-3">
        <Image
          src="/mindspace-192.png"
          width={48}
          height={48}
          alt=""
          className="rounded-xl"
          unoptimized
        />
        <span>Opening Mindspace…</span>
      </div>
    </div>
  ),
})

export default function WorkspacePage() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    void navigator.serviceWorker.ready
      .then(async ({ active }) => {
        await Promise.allSettled([
          import('@/components/App'),
          import('@/components/Editor'),
          import('@/components/Graph'),
        ])
        active?.postMessage(
          performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((url) => url.startsWith(location.origin + '/_next/static/')),
        )
      })
      .catch(() => console.warn('Offline cache unavailable'))
  }, [])
  return <Entry />
}
