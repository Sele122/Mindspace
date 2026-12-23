import Image from 'next/image'
import { ArrowRight, CalendarDays, NotebookPen, Waypoints } from 'lucide-react'

export const metadata = { title: 'Mindspace · A home for your notes' }

export default function Landing() {
  return (
    <div className="app">
      <div className="about mx-auto max-w-6xl px-5 sm:px-8 md:px-14">
        <div className="row wrap py-5 sm:py-8">
          <div className="flex gap-3 items-center">
            <Image
              src="/mindspace-192.png"
              width={40}
              height={40}
              alt=""
              className="rounded-xl"
              unoptimized
            />
            <h2>Mindspace</h2>
          </div>
          <a className="sub" href="/app">
            Open Mindspace
          </a>
        </div>
        <div className="relative isolate flex min-h-[56dvh] flex-col items-start justify-center py-12 md:py-20">
          <div className="scenery !top-0 !h-full" />
          <h1 className="max-w-xl text-balance text-[clamp(2.375rem,1.75rem+3.5vw,4.5rem)]">
            Give your thoughts somewhere to grow.
          </h1>
          <p className="mt-5 max-w-sm text-lg">
            A quiet place to write, connect ideas, and come back to what matters. Make it yours in a
            few steps, then keep your notes on this device.
          </p>
          <a href="/app" className="primary mt-8 inline-flex items-center gap-3">
            Open Mindspace <ArrowRight />
          </a>
        </div>
        <div className="grid gap-8 py-10 border-y border-[var(--line)] md:grid-cols-3 md:gap-10 md:py-14">
          {[
            [
              NotebookPen,
              'Capture',
              'Type a thought, speak it aloud or save a passage from a PDF. Organize it later.',
            ],
            [Waypoints, 'Connect', 'Link two notes and see how your ideas fit together on a map.'],
            [
              CalendarDays,
              'Rediscover',
              'Return to an older note each day and review the themes you explored this week.',
            ],
          ].map(([Icon, label, copy]) => (
            <div key={String(label)}>
              <Icon className="mb-4 text-[var(--accent)]" />
              <h2>{String(label)}</h2>
              <p className="mt-3">{String(copy)}</p>
            </div>
          ))}
        </div>
        <div className="py-14 max-w-lg">
          <h2>Bring it with you</h2>
          <p className="mt-3">
            Install Mindspace for offline writing. To move notes to another device, export a backup
            from Settings.
          </p>
        </div>
      </div>
    </div>
  )
}
