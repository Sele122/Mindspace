'use client'
import { useEffect } from 'react'

export default function PwaRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker
        .register('/sw.js')
        .catch(() => console.warn('Offline cache unavailable'))
    }
  }, [])
  return null
}
