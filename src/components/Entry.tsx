'use client'
import { useEffect, useState } from 'react'
import { get, set } from 'idb-keyval'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, Check, Moon, Sparkles, Sun } from 'lucide-react'
import dynamic from 'next/dynamic'
import { workspaceKey } from '@/lib/access'
import { colors, isTextSize, type Space, type TextSize } from './data'
import Select from './Select'

const Mindspace = dynamic(() => import('./App'), {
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

const focuses = [
  { name: 'Journal', description: 'Reflections and everyday moments' },
  { name: 'Projects', description: 'Plans and work in progress' },
  { name: 'Learning', description: 'Ideas worth remembering' },
  { name: 'Creative work', description: 'Room for experiments and drafts' },
  { name: 'Research', description: 'Questions, sources and discoveries' },
  { name: 'A little of everything', description: 'Start simple and find your rhythm' },
]

const themes = [
  { name: 'Paper', color: '#f5f1e8', accent: '#75806b' },
  { name: 'Forest', color: '#eaf0e8', accent: '#63836c' },
  { name: 'Midnight', color: '#252d32', accent: '#91b6a1' },
  { name: 'Lavender', color: '#f0edf5', accent: '#9484b4' },
  { name: 'Sand', color: '#f4ece2', accent: '#aa805d' },
] as const

type Theme = (typeof themes)[number]['name']

export default function Entry() {
  const [mode, setMode] = useState<'loading' | 'onboarding' | 'workspace' | 'error'>('loading')
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [focus, setFocus] = useState(focuses[0].name)
  const [theme, setTheme] = useState<Theme>('Paper')
  const [dark, setDark] = useState(false)
  const [serif, setSerif] = useState(false)
  const [textSize, setTextSize] = useState<TextSize>('standard')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    void get<Space>(workspaceKey)
      .then((saved) => {
        if (active) setMode(saved ? 'workspace' : 'onboarding')
      })
      .catch(() => {
        if (active) {
          setError('We couldn’t open this device’s saved workspace.')
          setMode('error')
        }
      })
    return () => {
      active = false
    }
  }, [])

  async function finish() {
    if (saving) return
    setSaving(true)
    setError('')
    const selectedFocus = focuses.find((option) => option.name === focus) || focuses[0]
    const selectedTheme = themes.find((option) => option.name === theme) || themes[0]
    const space: Space = {
      notes: [],
      collections:
        focus === 'A little of everything'
          ? []
          : [
              {
                id: crypto.randomUUID(),
                name: focus,
                description: selectedFocus.description,
                color: colors[0],
                created: Date.now(),
              },
            ],
      name: name.trim(),
      goal: focus,
      theme,
      dark: theme === 'Midnight' ? true : dark,
      serif,
      large: textSize === 'large',
      textSize,
      recent: [],
    }
    try {
      await set(workspaceKey, space)
      setMode('workspace')
    } catch {
      setError(
        'Your workspace couldn’t be saved on this device. Check your browser storage and try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  function changeTextSize(value: string) {
    if (!isTextSize(value)) throw new Error(`Unsupported text size: ${value}`)
    setTextSize(value)
  }

  if (mode === 'workspace') return <Mindspace />
  if (mode === 'loading')
    return (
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
          <span>Preparing your space…</span>
        </div>
      </div>
    )
  if (mode === 'error')
    return (
      <div className="app setup grid min-h-dvh place-items-center px-5">
        <main className="card w-full max-w-lg p-8 text-center">
          <Image
            src="/mindspace-192.png"
            width={48}
            height={48}
            alt=""
            className="mx-auto mb-5 rounded-xl"
            unoptimized
          />
          <h1 className="mb-3">Your space is safe</h1>
          <p role="alert">{error}</p>
          <button className="primary mt-5" onClick={() => location.reload()}>
            Try again
          </button>
        </main>
      </div>
    )

  const selectedTheme = themes.find((option) => option.name === theme) || themes[0]
  return (
    <div
      className={`app setup grid min-h-dvh place-items-center px-5 py-10 ${dark || theme === 'Midnight' ? 'dark' : ''}`}
      data-theme={theme}
      data-text-size={textSize}
    >
      <main className="card w-full max-w-2xl p-6 sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <Image
            src="/mindspace-192.png"
            width={40}
            height={40}
            alt=""
            className="rounded-xl"
            priority
            unoptimized
          />
          <span className="font-medium">Mindspace</span>
          <span className="ml-auto muted text-sm">A few steps · just for you</span>
        </div>

        <div
          className="mb-8 h-1.5 overflow-hidden rounded-full bg-[var(--line)]"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full rounded-full transition-[width]"
            style={{ width: `${((step + 1) / 3) * 100}%`, background: selectedTheme.accent }}
          />
        </div>

        {step === 0 ? (
          <section>
            <Sparkles className="mb-4" style={{ color: selectedTheme.accent }} />
            <p className="muted text-sm">MAKE IT YOURS · 1 OF 3</p>
            <h1 className="mt-2 text-3xl">A space that feels like yours.</h1>
            <p className="mt-3">What should we call you?</p>
            <label className="mt-5 grid gap-2">
              <span className="text-sm">Your name</span>
              <input
                className="field w-full"
                maxLength={80}
                autoComplete="given-name"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <h2 className="mt-7">What will you make space for?</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {focuses.map((option) => (
                <button
                  type="button"
                  key={option.name}
                  aria-pressed={focus === option.name}
                  className={`field min-h-16 justify-start text-left ${focus === option.name ? 'selected' : ''}`}
                  onClick={() => setFocus(option.name)}
                >
                  <span>
                    <span className="block font-medium">{option.name}</span>
                    <span className="muted text-sm">{option.description}</span>
                  </span>
                  {focus === option.name && <Check className="ml-auto shrink-0" />}
                </button>
              ))}
            </div>
          </section>
        ) : step === 1 ? (
          <section>
            <p className="muted text-sm">YOUR LOOK · 2 OF 3</p>
            <h1 className="mt-2 text-3xl">Pick a feeling.</h1>
            <p className="mt-3">Choose a palette. You can change it any time in Settings.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {themes.map((option) => (
                <button
                  type="button"
                  key={option.name}
                  aria-pressed={theme === option.name}
                  className={`rounded-xl border p-3 text-left transition ${theme === option.name ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]' : 'border-[var(--line)]'}`}
                  style={{
                    background: option.color,
                    color: option.name === 'Midnight' ? '#f3f2ed' : '#30332f',
                  }}
                  onClick={() => {
                    setTheme(option.name)
                    if (option.name === 'Midnight') setDark(true)
                  }}
                >
                  <span
                    className="mb-5 block h-8 w-8 rounded-full"
                    style={{ background: option.accent }}
                  />
                  <span className="font-medium">{option.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={`field ${!dark && theme !== 'Midnight' ? 'selected' : ''}`}
                aria-pressed={!dark && theme !== 'Midnight'}
                onClick={() => {
                  setDark(false)
                  if (theme === 'Midnight') setTheme('Paper')
                }}
              >
                <Sun /> Light
              </button>
              <button
                type="button"
                className={`field ${dark || theme === 'Midnight' ? 'selected' : ''}`}
                aria-pressed={dark || theme === 'Midnight'}
                onClick={() => {
                  setDark(true)
                  if (theme === 'Midnight') setTheme('Paper')
                }}
              >
                <Moon /> Dark
              </button>
            </div>
          </section>
        ) : (
          <section>
            <p className="muted text-sm">THE FINISHING TOUCHES · 3 OF 3</p>
            <h1 className="mt-2 text-3xl">Make reading comfortable.</h1>
            <p className="mt-3">Tune the editor now, or keep the calm defaults.</p>
            <label className="row mt-6">
              Book-style font
              <input
                type="checkbox"
                checked={serif}
                onChange={(event) => setSerif(event.target.checked)}
              />
            </label>
            <div className="row mt-2">
              <span>Text size</span>
              <Select
                className="w-[54%]"
                aria-label="Text size"
                value={textSize}
                onChange={changeTextSize}
                options={[
                  { value: 'small', label: 'Small' },
                  { value: 'standard', label: 'Standard' },
                  { value: 'large', label: 'Large' },
                ]}
              />
            </div>
            <div
              className="card mt-6 p-5"
              style={{ fontFamily: serif ? 'var(--display)' : undefined }}
            >
              <p className="muted text-sm">A LITTLE PREVIEW</p>
              <h2 className="mt-3 text-2xl">
                {name.trim() ? `${name.trim()}’s Mindspace` : 'Your Mindspace'}
              </h2>
              <p className="mt-2">A thoughtful place for {focus.toLowerCase()}.</p>
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="mt-5">
            {error}
          </p>
        )}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 0 ? (
            <button type="button" className="field" onClick={() => setStep(step - 1)}>
              <ArrowLeft /> Back
            </button>
          ) : (
            <span className="muted text-sm">Your notes stay on this device.</span>
          )}
          {step < 2 ? (
            <button
              type="button"
              className="primary"
              disabled={step === 0 && !name.trim()}
              onClick={() => setStep(step + 1)}
            >
              Continue <ArrowRight />
            </button>
          ) : (
            <button
              type="button"
              className="primary"
              disabled={saving}
              onClick={() => void finish()}
            >
              {saving ? 'Creating…' : 'Create my space'} <ArrowRight />
            </button>
          )}
        </div>
      </main>
    </div>
  )
}
