'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { get, set } from 'idb-keyval'
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { accessKey, type AccessMode, workspaceKey } from '@/lib/access'
import GoogleIcon from './GoogleIcon'
import type { Space } from './data'
import dynamic from 'next/dynamic'

const Mindspace = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => <div className="grid h-dvh place-items-center">Opening Mindspace…</div>,
})
type Step = 'choose' | 'login' | 'register' | 'guest'
type Profile = {
  email: string
  account: string
  name?: string
  backups: { id: string; createdAt: string }[]
  ai: boolean
}

function blankSpace(name: string): Space {
  return {
    notes: [],
    collections: [],
    name,
    dark: false,
    serif: false,
    large: false,
    recent: [],
  }
}

async function request(fields: Record<string, string>) {
  const response = await fetch('/workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Mindspace': '1' },
    body: JSON.stringify(fields),
    signal: AbortSignal.timeout(18000),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok)
    throw Error(
      data && typeof data.error === 'string' ? data.error : 'Unable to continue. Try again.',
    )
  if (!data || typeof data !== 'object')
    throw Error('Mindspace returned an invalid response. Please try again.')
  return data
}

async function status(): Promise<Profile | null> {
  try {
    return await request({ action: 'status' })
  } catch (error) {
    if (error instanceof Error && error.message === 'Sign in to use your account.') return null
    throw error
  }
}

export default function Entry() {
  const [mode, setMode] = useState<'loading' | 'workspace' | 'gate'>('loading')
  const [step, setStep] = useState<Step>('choose')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true
    async function initialize() {
      const local = await get<Space>(workspaceKey)
      const access = await get<AccessMode>(accessKey)
      const params = new URLSearchParams(location.search)
      const callback = params.has('auth') || params.has('authError')
      const callbackFailed = params.has('authError')
      let legacyAccount = false
      try {
        legacyAccount = localStorage.getItem('mindspace-account') === '1'
      } catch {
        legacyAccount = false
      }
      const message = {
        'google-unconfigured':
          'Google sign-in is unavailable. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server.',
        'google-failed': 'Google sign-in could not be completed. Try again.',
        'google-conflict':
          'This email is already linked to a different Google account. Sign in with the Google account previously linked to it.',
      }[params.get('authError') || '']
      if (message) setAuthError(message)
      if (callback && !callbackFailed) {
        params.delete('auth')
        params.delete('authError')
        history.replaceState(
          history.state,
          '',
          location.pathname + (params.size ? `?${params}` : '') + location.hash,
        )
      }

      if (access === 'guest' && local && !callback) {
        if (active) setMode('workspace')
        return
      }

      if (local && callbackFailed) {
        if (active) {
          setName(local.name)
          setMode('gate')
        }
        return
      }

      if (access === 'account' || legacyAccount || callback || !local) {
        let profile: Profile | null
        try {
          profile = await status()
        } catch (cause) {
          if (callback) {
            setAuthError('Mindspace could not confirm your Google sign-in. Please try again.')
            if (local) setName(local.name)
            if (active) setMode('gate')
            return
          }
          if (!local) throw cause
          await set(accessKey, 'guest')
          if (active) {
            setName(local.name)
            setMode('workspace')
          }
          return
        }
        if (callback && !callbackFailed && !profile) {
          setAuthError(
            'Google sign-in did not create an active Mindspace session. Please try again.',
          )
          if (local) setName(local.name)
          if (active) setMode('gate')
          return
        }
        if (profile) {
          if (!local)
            await set(workspaceKey, blankSpace(profile.name || profile.email.split('@')[0]))
          await set(accessKey, 'account')
          if (active) setMode('workspace')
          return
        }
      }

      if (local) {
        await set(accessKey, 'guest')
        if (active) {
          setName(local.name)
          setMode('workspace')
        }
        return
      }

      if (active) setMode('gate')
    }
    void initialize().catch((cause: unknown) => {
      if (!active) return
      setError(cause instanceof Error ? cause.message : 'Unable to open Mindspace. Try again.')
      setMode('gate')
    })
    return () => {
      active = false
    }
  }, [])

  async function continueAsGuest(guestName: string) {
    const cleanName = guestName.trim()
    if (!cleanName) throw Error('Enter your name to continue as a guest.')
    const existing = await get<Space>(workspaceKey)
    await set(workspaceKey, existing ? { ...existing, name: cleanName } : blankSpace(cleanName))
    await set(accessKey, 'guest')
    setMode('workspace')
  }

  async function continueWithAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    const action = step === 'register' ? 'register' : 'login'
    const accountName = String(fields.name || '').trim()
    await request({
      action,
      email: String(fields.email || '').trim(),
      password: String(fields.password || ''),
      ...(action === 'register' ? { name: accountName } : {}),
    })
    const profile = await status()
    if (!profile) throw Error('Sign-in did not create an active session. Try again.')
    const existing = await get<Space>(workspaceKey)
    if (!existing)
      await set(
        workspaceKey,
        blankSpace(accountName || profile.name || profile.email.split('@')[0]),
      )
    await set(accessKey, 'account')
    setMode('workspace')
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (step === 'guest') {
        const guestName = String(new FormData(e.currentTarget).get('name') || '')
        await continueAsGuest(guestName)
      } else {
        await continueWithAccount(e)
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to continue. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'workspace') return <Mindspace />
  if (mode === 'loading')
    return <div className="app grid min-h-dvh place-items-center">Opening Mindspace…</div>

  return (
    <div className="app grid min-h-dvh place-items-center px-5 py-10">
      <main className="card w-full max-w-lg p-6 sm:p-9">
        <a className="sub mb-6" href="/">
          <ArrowLeft size="1rem" />
          Back to Mindspace
        </a>
        <h1 className="mb-2 text-3xl">Welcome to Mindspace</h1>
        <p className="mb-7">
          {step === 'choose'
            ? 'Sign in, create an account, or continue with a private workspace on this device.'
            : step === 'guest'
              ? 'Your guest notes stay on this device. You can create an account later to sync them.'
              : step === 'register'
                ? 'Create an account to access your notes on your other devices.'
                : 'Sign in to continue to your workspace.'}
        </p>

        {authError && (
          <p role="alert" className="mb-4 rounded-lg border border-[var(--line)] p-3">
            {authError}
          </p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-[var(--line)] p-3">
            {error}
          </p>
        )}

        {step === 'choose' ? (
          <div className="grid gap-3">
            <a
              className="field flex min-h-11 items-center justify-center gap-3"
              href="/auth/google"
            >
              <GoogleIcon />
              Continue with Google
            </a>
            <button className="primary min-h-11" onClick={() => setStep('register')}>
              <Mail size="1rem" />
              Create an account
              <ArrowRight size="1rem" className="ml-auto" />
            </button>
            <button className="field min-h-11 justify-center" onClick={() => setStep('login')}>
              Sign in with email
            </button>
            <button className="sub mt-2 justify-center" onClick={() => setStep('guest')}>
              Continue as a guest
            </button>
          </div>
        ) : step === 'guest' ? (
          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-2">
              <span>Your name</span>
              <input
                autoFocus
                className="field"
                name="name"
                autoComplete="name"
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <button className="primary justify-center" disabled={busy}>
              <UserRound size="1rem" />
              Continue as a guest
            </button>
          </form>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            {step === 'register' && (
              <label className="grid gap-2">
                <span>Your name</span>
                <input
                  autoFocus
                  className="field"
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </label>
            )}
            <label className="grid gap-2">
              <span>Email</span>
              <input
                className="field"
                type="email"
                name="email"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
            <label className="grid gap-2">
              <span>Password</span>
              <input
                className="field"
                type="password"
                name="password"
                autoComplete={step === 'register' ? 'new-password' : 'current-password'}
                minLength={10}
                maxLength={128}
                required
              />
            </label>
            <button className="primary justify-center" disabled={busy}>
              <LockKeyhole size="1rem" />
              {busy ? 'Please wait…' : step === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
        )}

        {step !== 'choose' && (
          <button
            className="sub mt-5"
            disabled={busy}
            onClick={() => {
              setError('')
              setStep('choose')
            }}
          >
            <ArrowLeft size="1rem" />
            Back to sign-in options
          </button>
        )}
      </main>
    </div>
  )
}
