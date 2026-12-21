'use client'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'

const Entry = dynamic(() => import('@/components/Entry'), {
  ssr: false,
  loading: () => <div className="grid h-dvh place-items-center">Opening Mindspace…</div>,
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
