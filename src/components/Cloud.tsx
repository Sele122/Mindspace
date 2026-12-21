import { useState, useRef, useEffect } from 'react'
import { get, set, del } from 'idb-keyval'
import { Cloud, CloudOff } from 'lucide-react'
import { parseBackup, type Space } from './data'
import type { Actions } from './App'
import { accessKey, type AccessMode } from '@/lib/access'
import GoogleIcon from './GoogleIcon'

type Profile = {
  email: string
  account: string
  backups: { id: string; createdAt: string }[]
  ai: boolean
}
type Base = { account: string; id: string; copy: string }
const key = 'mindspace-sync'
class AccountError extends Error {}
class SignInRequired extends AccountError {}
async function call(action: string, fields: object = {}) {
  const response = await fetch('/workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Mindspace': '1' },
    body: JSON.stringify({ action, ...fields }),
    signal: AbortSignal.timeout(18000),
  })
  const data = await response.json()
  if (response.status === 401) throw new SignInRequired('Please sign in again.')
  if (!response.ok) throw new AccountError(data.error || 'Couldn’t update your notes. Try again.')
  return data
}
export function useCloud(space: Space, replace: (s: Space) => void, canPull: boolean) {
  const [profile, user] = useState<Profile | null>(null),
    [base, mark] = useState<Base | null>(null),
    [message, tell] = useState(''),
    [busy, setBusy] = useState(false),
    [conflict, stop] = useState(false)
  const latest = useRef(space)
  latest.current = space
  const running = useRef(false)
  const allowPull = useRef(canPull)
  allowPull.current = canPull
  async function run(fn: () => Promise<void>) {
    if (running.current) return
    running.current = true
    setBusy(true)
    tell('')
    try {
      await fn()
    } catch (e) {
      if (e instanceof SignInRequired) {
        user(null)
        mark(null)
      }
      tell(
        e instanceof AccountError
          ? e.message
          : 'Couldn’t update your account. Check your connection and try again.',
      )
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  async function remember(value: Base | null) {
    if (value) await set(key, value)
    else await del(key)
    mark(value)
    stop(false)
  }
  async function check() {
    const result: Profile = await call('status')
    user(result)
    const saved = await get<Base>(key)
    if (saved?.account === result.account) mark(saved)
    else mark(null)
    return result
  }
  useEffect(() => {
    let active = true
    async function checkSession() {
      await check()
    }
    void get<AccessMode>(accessKey)
      .then((access) => {
        if (active && access === 'account') return run(checkSession)
      })
      .catch(() => {
        if (active) tell('Could not check this device’s saved sign-in state.')
      })
    return () => {
      active = false
    }
  }, [])
  async function push(account: string, previous: string) {
    const workspace = latest.current
    const { id } = await call('save', { workspace, account, previous })
    await remember({ account, id, copy: JSON.stringify(workspace) })
    await check()
  }
  async function pull(account: string, id: string, latestId: string) {
    const original = latest.current
    const data = await call('load', { id })
    const workspace = parseBackup(JSON.stringify(data.workspace))
    if (original !== latest.current || (canPull && !allowPull.current))
      throw new AccountError('Your notes changed while we were saving. Try again.')
    await remember({
      account,
      id: latestId,
      copy: id === latestId ? JSON.stringify(workspace) : '',
    })
    replace(workspace)
  }
  async function sync() {
    if (!base || !profile || conflict) return
    await run(async () => {
      const cloud = await check()
      if (cloud.account !== base.account) {
        mark(null)
        return
      }
      const head = cloud.backups[0]?.id ?? ''
      const changed = base.copy !== JSON.stringify(latest.current)
      if (base.id !== head) {
        if (changed || !head) {
          stop(true)
          return
        }
        if (canPull && allowPull.current) await pull(cloud.account, head, head)
        else tell('Your notes changed on another device. Go to Home to see the changes.')
      } else if (changed) await push(base.account, head)
    })
  }
  useEffect(() => {
    if (!profile || !base || conflict) return
    const t = setTimeout(() => {
      if (canPull || base.copy !== JSON.stringify(space)) void sync()
    }, 1700)
    const timer = setInterval(() => {
      if (!document.hidden) void sync()
    }, 30000)
    window.addEventListener('online', sync)
    window.addEventListener('focus', sync)
    return () => {
      clearTimeout(t)
      clearInterval(timer)
      window.removeEventListener('online', sync)
      window.removeEventListener('focus', sync)
    }
  }, [space, base?.id, profile?.account, canPull, conflict])
  return {
    profile,
    base,
    message,
    busy,
    conflict,
    run,
    check,
    push,
    pull,
    remember,
    sync,
    logout: async () => {
      await call('logout')
      await set(accessKey, 'guest')
      await remember(null)
      user(null)
    },
  }
}
export default function Account({ a }: { a: Actions }) {
  const { profile, base, message, busy, conflict, run, check, push, pull, remember, sync, logout } =
    a.cloud
  const [register, toggle] = useState(false)
  const head = profile?.backups[0]?.id || ''
  return (
    <section>
      <h2>{base ? <Cloud /> : <CloudOff />}Account and devices</h2>
      {!profile ? (
        <>
          <p>
            Keep your notes on this device, or sign in to use them on other devices. You choose when
            to start sharing notes across devices.
          </p>
          <form
            className="mt-4 flex gap-3 flex-wrap"
            onSubmit={(e) => {
              e.preventDefault()
              const fields = Object.fromEntries(new FormData(e.currentTarget))
              void run(async () => {
                await call(register ? 'register' : 'login', fields)
                await set(accessKey, 'account')
                await check()
              })
            }}
          >
            {register && (
              <input
                aria-label="Name"
                className="field grow"
                autoComplete="name"
                name="name"
                required
                maxLength={80}
                placeholder="Your name"
              />
            )}
            <input
              aria-label="Email"
              className="field grow"
              type="email"
              autoComplete="email"
              name="email"
              required
              placeholder="Email"
            />
            <input
              className="field grow"
              type="password"
              minLength={10}
              maxLength={128}
              required
              name="password"
              placeholder="Password (10+ characters)"
              autoComplete={register ? 'new-password' : 'current-password'}
            />
            <button disabled={busy} className="primary">
              {register ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <button className="sub mt-3" onClick={() => toggle(!register)}>
            {register ? 'Already registered? Sign in' : 'Create a free account'}
          </button>
          <a className="field mt-3 inline-flex justify-center gap-3" href="/auth/google">
            <GoogleIcon />
            Continue with Google
          </a>
        </>
      ) : (
        <>
          <p>
            {profile.email} ·{' '}
            {conflict
              ? 'Both copies changed. Choose which to keep.'
              : base
                ? 'Keeping devices up to date'
                : 'This device only'}
          </p>
          <p className="my-3">
            When you turn on automatic updates, your account saves your notes, attachments,
            settings, trash and search history. We keep the last ten backups. Signing out leaves a
            copy in this browser.
          </p>
          <div className="flex flex-wrap gap-3">
            {(!base || conflict) && (
              <button
                disabled={busy}
                className="primary"
                onClick={() =>
                  a.confirm(
                    `Save your Mindspace notes and settings to ${profile.email}? This replaces the copy in your account on all connected devices.`,
                    'Save to account',
                    () => run(() => push(profile.account, head)),
                  )
                }
              >
                Use this device’s copy
              </button>
            )}
            {base && (
              <>
                <button disabled={busy || conflict} className="field" onClick={sync}>
                  Update now
                </button>
                <button disabled={busy} className="field" onClick={() => run(() => remember(null))}>
                  Pause automatic updates
                </button>
              </>
            )}
            <button
              disabled={busy}
              className="field"
              onClick={() =>
                run(async () => {
                  await check()
                })
              }
            >
              Refresh backups
            </button>
            <button disabled={busy} className="field" onClick={() => run(logout)}>
              Sign out
            </button>
          </div>
          {head && (
            <details className="mt-4" open={!base || conflict}>
              <summary>Backups in your account</summary>
              {profile.backups.map((b) => (
                <button
                  className="choice"
                  disabled={busy}
                  key={b.id}
                  onClick={() =>
                    a.confirm(
                      'Replace the notes and settings on this device with this backup and turn on automatic updates? Download a backup first if you want to keep both copies.',
                      'Restore and update',
                      () => run(() => pull(profile.account, b.id, head)),
                    )
                  }
                >
                  {b.id === head ? 'Use latest backup' : 'Restore'} ·{' '}
                  {new Date(b.createdAt).toLocaleString()}
                </button>
              ))}
            </details>
          )}
        </>
      )}
      <p role="status" className="mt-2">
        {busy ? 'Connecting…' : message}
      </p>
    </section>
  )
}
