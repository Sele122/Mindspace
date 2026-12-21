import { useState, useRef, useEffect } from 'react'
import {
  Folder,
  BookOpen,
  Leaf,
  Lightbulb,
  Layers,
  Briefcase,
  Mic,
  Square,
  ArrowRight,
  Trash2,
  History,
  CalendarDays,
  ChevronDown,
} from 'lucide-react'
import type { Actions } from './App'
import { type Collection, type Note, ago, plain, title, newNote, html, uid, colors } from './data'
export const icons = { Folder, Book: BookOpen, Leaf, Idea: Lightbulb, Layers, Work: Briefcase }
export function Mark({ c, size = 17 }: { c: Collection; size?: number }) {
  const Icon = icons[c.icon || 'Folder'] || Folder
  return <Icon size={`${size / 16}rem`} color={c.color} fill={c.color + '22'} />
}
export function PreferencesExtra({ a }: { a: Actions }) {
  const { theme = 'Paper', hidden = [] } = a.space
  return (
    <section>
      <h2>Personalization</h2>
      <div className="flex flex-wrap gap-2 mb-5">
        {(['Paper', 'Forest', 'Midnight', 'Lavender', 'Sand'] as const).map((t) => (
          <button
            className={'field ' + (t === theme ? 'selected' : '')}
            aria-pressed={t === theme}
            onClick={() => a.update({ theme: t, dark: t === 'Midnight' })}
            key={t}
          >
            {t}
          </button>
        ))}
      </div>
      <button className="choice" onClick={() => a.show({ kind: 'Make it yours' })}>
        Set up your workspace <ArrowRight />
      </button>
      <p className="mt-5">Visible on Home</p>
      {['Pinned', 'Recent notes', 'Space insight', 'Daily rediscovery', 'Weekly report'].map(
        (label) => (
          <label key={label} className="row">
            {label}
            <input
              type="checkbox"
              checked={!hidden.includes(label)}
              onChange={() =>
                a.update({
                  hidden: hidden.includes(label)
                    ? hidden.filter((x) => x !== label)
                    : [...hidden, label],
                })
              }
            />
          </label>
        ),
      )}
      <button className="choice" onClick={() => a.go('Trash')}>
        <Trash2 />
        Trash · {a.space.trash?.length || 0}
      </button>
      <button
        className="choice"
        onClick={() => a.update({ recent: [] })}
        disabled={!a.space.recent.length}
      >
        Clear recent searches
      </button>
    </section>
  )
}
export function Welcome({ a }: { a: Actions }) {
  const [name, set] = useState(a.space.name === 'Alex Morgan' ? '' : a.space.name),
    [goal, pick] = useState(a.space.goal || 'Journal')
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const list = a.space.collections
        const found = list.find((c) => c.name === goal)
        a.update({
          name: name.trim(),
          goal,
          collections: found
            ? list
            : [
                {
                  id: uid(),
                  name: goal,
                  color: colors[0],
                  created: Date.now(),
                  description: `A space for ${goal.toLowerCase()}.`,
                },
                ...list,
              ],
        })
        a.show(null)
        a.notify('Workspace personalized')
      }}
    >
      <p>Choose a focus and we’ll set up a collection for you.</p>
      <input
        className="field"
        placeholder="Your name"
        data-focus
        required
        pattern=".*\S.*"
        value={name}
        onChange={(e) => set(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {['Journal', 'Study', 'Creative work', 'Research', 'Projects'].map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={goal === g}
            className={'field ' + (goal === g ? 'selected' : '')}
            onClick={() => pick(g)}
          >
            {g}
          </button>
        ))}
      </div>
      <button className="primary">Personalize Mindspace</button>
    </form>
  )
}
export function Review({ a }: { a: Actions }) {
  const hidden = a.space.hidden || []
  const day = 86400000
  const week = a.active.filter((n) => n.updated > Date.now() - 7 * day)
  const pool = a.active.filter((n) => n.created < Date.now() - day)
  const daily = pool[Math.floor(Date.now() / day) % pool.length]
  const themes = [...new Set(week.flatMap((n) => n.tags))].filter(
    (t) => week.filter((n) => n.tags.includes(t)).length > 1,
  )
  const pending = week.filter((n) => /\?|\btodo\b|\bnext\b/i.test(plain(n)))
  return (
    <div className="mt-7 grid gap-5">
      {daily && !hidden.includes('Daily rediscovery') && (
        <div className="card">
          <div className="row wrap">
            <h2>Daily rediscovery</h2>
            <time>{ago(daily.created)}</time>
          </div>
          <button className="block w-full text-left" onClick={() => a.open(daily)}>
            <h3>{title(daily)}</h3>
            <p className="line-clamp-2">{plain(daily)}</p>
          </button>
        </div>
      )}
      {!hidden.includes('Weekly report') && (
        <details className="card group">
          <summary className="flex items-center gap-3 font-medium">
            <CalendarDays />
            Your week in Mindspace
            <span className="ml-auto muted text-sm whitespace-nowrap max-sm:hidden">
              Last 7 days
            </span>
            <ChevronDown className="muted transition-transform group-open:rotate-180 max-sm:ml-auto" />
          </summary>
          <p className="mt-4">
            {week.length} notes touched · {week.filter((n) => !n.collection).length} waiting to be
            filed
          </p>
          <p>
            {themes.length
              ? 'Recurring themes: ' + themes.join(', ')
              : 'Tag notes to discover themes across the week.'}
          </p>
          {!!pending.length && <p className="mt-4 font-medium">Questions and next steps</p>}
          {pending.map((n) => (
            <button className="choice" key={n.id} onClick={() => a.open(n)}>
              {title(n)}
              <ArrowRight />
            </button>
          ))}
          {week.length > 0 && (
            <button
              className="field mt-4"
              onClick={() =>
                a.create(
                  newNote(
                    'Weekly review · ' + new Date().toLocaleDateString(),
                    html(
                      `Themes: ${themes.join(', ')}\n\nThis week\n${week.map((n) => title(n)).join('\n')}\n\nFollow up\n${pending.map((n) => title(n)).join('\n')}`,
                    ),
                    '',
                    ['review'],
                  ),
                  true,
                )
              }
            >
              Save report as note
            </button>
          )}
        </details>
      )}
    </div>
  )
}
export function Trash({ a }: { a: Actions }) {
  const trash = a.space.trash || []
  return (
    <>
      <h1>Trash</h1>
      <p className="my-5">
        Restore deleted notes for 30 days. Older backups may still contain deleted notes.
      </p>
      {!trash.length && <div className="empty">Trash is empty.</div>}
      {trash.map((n) => {
        const rest = trash.filter((t) => t.id !== n.id)
        return (
          <div key={n.id} className="row py-4 border-b border-[var(--line)]">
            <div className="min-w-0 flex-1">
              <h3 className="truncate">{title(n)}</h3>
              <time>{ago(n.deleted)}</time>
            </div>
            <button
              className="field"
              onClick={() => {
                const { deleted, ...note } = n
                a.update({
                  trash: rest,
                  notes: [
                    {
                      ...note,
                      collection: a.space.collections.some((c) => c.id === note.collection)
                        ? note.collection
                        : '',
                    },
                    ...a.space.notes,
                  ],
                })
                a.notify('Restored')
              }}
            >
              Restore
            </button>
            <button
              className="icon danger"
              title="Delete permanently"
              onClick={() =>
                a.confirm('Permanently remove this note from Trash?', 'Delete', () =>
                  a.update({ trash: rest }),
                )
              }
            >
              <Trash2 />
            </button>
          </div>
        )
      })}
    </>
  )
}
export function HistoryList({
  n,
  restore,
}: {
  n: Note
  restore: (v: NonNullable<Note['history']>[number]) => void
}) {
  return (
    <details className="mt-5">
      <summary>Earlier versions · {n.history?.length || 0}</summary>
      {!n.history?.length && (
        <p className="mt-2">Earlier versions appear when you edit this note.</p>
      )}
      {n.history?.map((v, i) => (
        <button key={i} className="choice" onClick={() => restore(v)}>
          <History />
          <div className="flex-1 min-w-0">
            <div className="truncate">
              {v.title} · {plain({ ...n, body: v.body })}
            </div>
            <time>{new Date(v.updated).toLocaleString()}</time>
          </div>
          Restore
        </button>
      ))}
    </details>
  )
}
export function Commands({ a, q }: { a: Actions; q: string }) {
  const commands: [string, () => void][] = [
    ['Quick Capture', () => a.show({ kind: 'Quick Capture' })],
    ['New note', () => a.create(newNote(), true)],
    ['New collection', () => a.show({ kind: 'New collection' })],
    [
      'Switch theme',
      () => {
        a.update({ dark: !a.space.dark })
        a.show(null)
      },
    ],
    ...(
      [
        'Inbox',
        'Trash',
        'Settings',
        'AI Companion',
        'Knowledge Graph',
        'Home',
        'Archive',
        'Collections',
        'All Notes',
      ] as const
    ).map((p) => [p, () => a.go(p)] as [string, () => void]),
  ]
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {commands
        .filter(([label]) => label.toLowerCase().includes(q))
        .slice(0, q ? 12 : 4)
        .map(([label, run]) => (
          <button className="field" key={label} onClick={run}>
            {label}
          </button>
        ))}
    </div>
  )
}
export function InboxView({ a }: { a: Actions }) {
  const notes = a.active.filter((n) => !n.collection)
  return (
    <>
      <div className="row">
        <h1>Inbox</h1>
        <button className="primary" onClick={() => a.show({ kind: 'Quick Capture' })}>
          Capture
        </button>
      </div>
      <p className="mt-3 mb-6">
        Notes without a collection appear here. We suggest a collection when tags match.
      </p>
      {!notes.length && <p className="empty">All caught up. New unfiled notes appear here.</p>}
      {notes.map((n) => {
        const match = a.active.find((m) => m.collection && m.tags.some((t) => n.tags.includes(t)))
        const c = a.space.collections.find((c) => c.id === match?.collection)
        return (
          <div
            className="flex flex-wrap gap-3 py-5 items-center border-b border-[var(--line)]"
            key={n.id}
          >
            <button className="flex-1 min-w-40 text-left block" onClick={() => a.open(n)}>
              <h3>{title(n)}</h3>
              <p className="line-clamp-2">{plain(n)}</p>
            </button>
            {c && (
              <button className="field" onClick={() => a.patch(n.id, { collection: c.id })}>
                File in {c.name}
              </button>
            )}
            <select
              className="field"
              value=""
              aria-label="File note"
              onChange={(e) =>
                e.target.value === 'new'
                  ? a.show({ kind: 'New collection' })
                  : a.patch(n.id, { collection: e.target.value })
              }
            >
              <option value="" disabled>
                Move to…
              </option>
              {a.space.collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="new">New collection</option>
            </select>
          </div>
        )
      })}
    </>
  )
}

type Speech = {
  start: () => void
  stop: () => void
  abort: () => void
  lang: string
  continuous: boolean
  onresult: (e: {
    resultIndex: number
    results: ArrayLike<ArrayLike<{ transcript: string }>>
  }) => void
  onend: () => void
  onerror: () => void
}
export function Voice({
  append,
  notify,
}: {
  append: (value: string) => void
  notify: (s: string) => void
}) {
  const ref = useRef<Speech | null>(null)
  const [live, set] = useState(false)
  const w = window as unknown as Record<string, new () => Speech>
  const Engine = w.SpeechRecognition || w.webkitSpeechRecognition
  useEffect(() => () => ref.current?.abort(), [])
  if (!Engine) return null
  return (
    <button
      title={live ? 'Stop dictation' : 'Voice capture'}
      className={'icon ' + (live ? 'selected' : '')}
      onClick={() => {
        if (live) {
          ref.current?.stop()
          return
        }
        if (
          !window.confirm(
            'Turn speech into text? Your browser may send audio to another service to do this.',
          )
        )
          return
        try {
          const engine = new Engine()
          ref.current = engine
          engine.lang = navigator.language
          engine.continuous = true
          engine.onresult = (e) => {
            for (let i = e.resultIndex; i < e.results.length; i++)
              append(e.results[i][0].transcript)
          }
          engine.onerror = () => {
            set(false)
            notify('Dictation unavailable. Check microphone access.')
          }
          engine.onend = () => set(false)
          engine.start()
          set(true)
        } catch {
          notify('Microphone unavailable')
        }
      }}
    >
      {live ? <Square /> : <Mic />}
    </button>
  )
}
