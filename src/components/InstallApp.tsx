import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// The browser may offer installation long before the user opens Settings.
let offer: InstallPrompt | null = null
let installed =
  typeof window !== 'undefined' &&
  ((typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone))

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    offer = event as InstallPrompt
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    offer = null
  })
}

export default function InstallApp() {
  const [ready, setReady] = useState(Boolean(offer))
  const [done, setDone] = useState(installed)
  const [message, report] = useState('')
  useEffect(() => {
    const refresh = () => {
      setReady(Boolean(offer))
      setDone(installed)
    }
    window.addEventListener('beforeinstallprompt', refresh)
    window.addEventListener('appinstalled', refresh)
    return () => {
      window.removeEventListener('beforeinstallprompt', refresh)
      window.removeEventListener('appinstalled', refresh)
    }
  }, [])

  async function install() {
    const prompt = offer
    if (!prompt) return
    offer = null
    setReady(false)
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      report(choice.outcome === 'accepted' ? 'Installation requested.' : 'Installation cancelled.')
    } catch {
      report('Use the browser menu to install Mindspace instead.')
    }
  }

  return (
    <section className="install-app">
      <div className="flex items-center gap-3">
        <Image
          width={46}
          height={46}
          className="rounded-xl"
          src="/mindspace-192.png"
          alt=""
          unoptimized
        />
        <div>
          <h2>{done ? 'Mindspace installed' : 'Install Mindspace'}</h2>
          <p>Open your notes from your home screen, even when you’re offline.</p>
        </div>
      </div>
      {!done && (
        <>
          {ready && (
            <button className="primary mt-4" onClick={install}>
              <Download />
              Install on this device
            </button>
          )}
          <p role="status">{message}</p>
          <details className="mt-4" open={!ready}>
            <summary>Install on a phone</summary>
            <p className="mt-2">Open Mindspace in your phone’s browser.</p>
            <p>
              <strong>iPhone:</strong> In Safari, tap Share → Add to Home Screen → Add.
            </p>
            <p>
              <strong>Android:</strong> In Chrome, tap ⋮ → Add to Home screen → Install.
            </p>
            <p className="mt-2">
              Already have notes? Download a backup before installing. If your notes don’t appear in
              the app, restore the backup in Settings.
            </p>
          </details>
        </>
      )}
    </section>
  )
}
