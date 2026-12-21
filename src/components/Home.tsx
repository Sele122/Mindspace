import { Voice, Review, Mark } from './Tools'
import Image from 'next/image'
import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Folder,
  ChevronDown,
  Check,
  Tag,
  ImagePlus,
  Pin,
  Leaf,
  Lightbulb,
  BookOpen,
  FileText,
  Clock3,
  X,
  Orbit,
  ArrowUpRight,
  Plus,
  Layers,
  PenLine,
} from 'lucide-react'
import type { Actions } from './App'
import { type Note, ago, newNote, html, plain, tags, title } from './data'
export function readImage(file: File, done: (url: string) => void, fail: () => void) {
  if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) return fail()
  const reader = new FileReader()
  reader.onload = () => done(String(reader.result))
  reader.onerror = fail
  reader.readAsDataURL(file)
}
export function Capture({
  clip = '',
  a,
  full = false,
  initial = '',
}: {
  a: Actions
  full?: boolean
  clip?: string
  initial?: string
}) {
  const [text, write] = useState(clip),
    [name, set] = useState(''),
    [c, choose] = useState(initial),
    [tag, label] = useState(''),
    [extra, toggle] = useState(full),
    [image, attach] = useState(''),
    [err, error] = useState(false)
  const [pdf, setPdf] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const collectionPicker = useRef<HTMLDivElement>(null)
  const collectionTrigger = useRef<HTMLButtonElement>(null)
  const collectionMenuId = useId()
  const [collectionOpen, setCollectionOpen] = useState(false)
  const collection = a.space.collections.find((x) => x.id === c)
  const enabled = !!(name.trim() || text.trim() || image)
  useEffect(() => {
    if (!collectionOpen) return
    function dismissOutside(event: PointerEvent) {
      if (!collectionPicker.current?.contains(event.target as Node)) setCollectionOpen(false)
    }
    function dismissEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setCollectionOpen(false)
        collectionPicker.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissEscape)
    }
  }, [collectionOpen])
  function chooseCollection(id: string) {
    choose(id)
    setCollectionOpen(false)
    collectionTrigger.current?.focus()
  }
  function submit() {
    if (!enabled) {
      ref.current?.focus()
      return
    }
    a.create(
      newNote(
        name.trim() || text.trim().split('\n')[0].slice(0, 54) || 'Image',
        html(text.trim()).replace(
          /https?:\/\/[^\s<>]+/gi,
          (match) =>
            `<a href="${match.replaceAll('"', '&quot;')}" target="_blank" rel="noopener noreferrer">${match}</a>`,
        ) + (image ? `<img src="${image}">` : ''),
        collection?.id,
        tags(tag || (/https?:\/\//.test(text) ? 'clip' : '')),
      ),
    )
    if (ref.current) ref.current.style.height = ''
    write('')
    set('')
    choose('')
    label('')
    toggle(false)
    attach('')
    error(false)
  }
  return (
    <div
      className={'capture ' + (full ? 'full' : '')}
      onKeyDown={(e) => {
        if (!pdf.startsWith('Reading') && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
      }}
    >
      {extra && (
        <input
          className="w-full mb-3 font-medium"
          placeholder="Title (optional)"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
      )}
      <textarea
        data-focus
        ref={ref}
        rows={full ? 5 : 2}
        value={text}
        placeholder="What’s on your mind?"
        onChange={(e) => {
          write(e.target.value)
          e.target.style.height = 'auto'
          e.target.style.height = Math.max(full ? 135 : 54, e.target.scrollHeight) + 'px'
        }}
      />
      {extra && (
        <input
          className="w-full mb-3"
          placeholder="Tags, separated by commas"
          value={tag}
          onChange={(e) => label(e.target.value)}
        />
      )}
      {image && (
        <button className="mb-2" onClick={() => attach('')} title="Remove image">
          <Image alt="Attached image" width={64} height={64} className="h-16 w-auto" src={image} />
          <X />
        </button>
      )}
      {err && <p>Choose a PNG, JPEG, GIF or WebP image.</p>}
      {pdf && (
        <p role="status" className="mb-3">
          {pdf}
        </p>
      )}
      <div className="flex items-center gap-2 muted">
        <div className="selectWrap collection-picker" ref={collectionPicker}>
          <button
            type="button"
            className="field collection-trigger"
            aria-label="Assign collection"
            aria-expanded={collectionOpen}
            aria-controls={collectionMenuId}
            ref={collectionTrigger}
            onClick={() => setCollectionOpen((open) => !open)}
          >
            <Folder size="1rem" color={collection?.color} />
            <span className="truncate max-w-32">{collection?.name || 'Collection'}</span>
            <ChevronDown size="0.875rem" className={collectionOpen ? 'is-rotated' : ''} />
          </button>
          {collectionOpen && (
            <div
              className="collection-menu"
              id={collectionMenuId}
              role="group"
              aria-label="Choose a collection"
            >
              <button
                type="button"
                className="collection-option"
                aria-pressed={!c}
                onClick={() => chooseCollection('')}
              >
                <Folder size="1rem" />
                <span>No collection</span>
                {!c && <Check size="1rem" className="collection-check" />}
              </button>
              {a.space.collections.map((x) => (
                <button
                  type="button"
                  key={x.id}
                  className="collection-option"
                  aria-pressed={c === x.id}
                  onClick={() => chooseCollection(x.id)}
                >
                  <Folder size="1rem" color={x.color} />
                  <span className="truncate">{x.name}</span>
                  {c === x.id && <Check size="1rem" className="collection-check" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <i />
        {!full && (
          <button
            className="icon"
            title="Add tags or title"
            aria-expanded={extra}
            onClick={() => toggle(!extra)}
          >
            <Tag />
          </button>
        )}
        <Voice notify={a.notify} append={(v) => write((old) => (old + ' ' + v).trim())} />
        <label className="icon relative" title="Attach image or import PDF text">
          <ImagePlus />
          <input
            className="absolute inset-0 opacity-0 w-full cursor-pointer"
            type="file"
            aria-label="Attach image or import PDF text"
            accept="application/pdf,image/png,image/webp,image/gif,image/jpeg"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file?.type === 'application/pdf') {
                e.currentTarget.value = ''
                setPdf('Reading PDF on this device…')
                try {
                  if (file.size > 15000000) throw Error()
                  const { extractText } = await import('unpdf')
                  const { text } = await extractText(new Uint8Array(await file.arrayBuffer()), {
                    mergePages: true,
                  })
                  if (!text.trim()) throw Error()
                  write((t) => [t, text].filter(Boolean).join('\n'))
                  set((n) => n || file.name)
                  label((t) => t || 'pdf')
                  toggle(true)
                  setPdf('')
                } catch {
                  setPdf('Try a PDF under 15 MB with selectable text and no password.')
                }
                return
              }
              setPdf('')
              if (file)
                readImage(
                  file,
                  (url) => {
                    attach(url)
                    error(false)
                  },
                  () => error(true),
                )
              e.target.value = ''
            }}
          />
        </label>
        <div className="ml-auto" />
        <button
          className={'primary ' + (!full ? 'send' : '')}
          disabled={(full && !enabled) || pdf.startsWith('Reading')}
          title="Save thought"
          onClick={submit}
        >
          {full ? 'Save note' : <ArrowUp size="1.3125rem" />}
        </button>
      </div>
    </div>
  )
}
export function Category({ n, a }: { n: Note; a: Actions }) {
  const c = a.space.collections.find((x) => x.id === n.collection)
  return (
    <span className="category">
      <b style={{ background: c?.color || 'var(--muted)' }} />
      <span className="truncate">{c?.name || 'Inbox'}</span>
    </span>
  )
}
export function NoteCard({ a, n }: { a: Actions; n: Note }) {
  const c = a.space.collections.find((x) => x.id === n.collection)
  const Icon =
    (
      { c0: Leaf, c1: Layers, c2: BookOpen, c3: Lightbulb, c4: PenLine } as Record<
        string,
        typeof Leaf
      >
    )[n.collection] || FileText
  return (
    <article className="card noteCard">
      <div className="row">
        <span className="tile" style={{ color: c?.color, background: c?.color + '24' }}>
          <Icon size="1.3125rem" />
        </span>
        <button
          className="icon muted"
          title="Unpin"
          onClick={() => a.patch(n.id, { pinned: false })}
        >
          <Pin size="1rem" fill="currentColor" />
        </button>
      </div>
      <h3>
        <button className="cover line-clamp-2 w-full text-left" onClick={() => a.open(n)}>
          {title(n)}
        </button>
      </h3>
      <p className="line-clamp-2">{plain(n) || 'Empty note'}</p>
      <div className="row mt-auto pt-5">
        <Category a={a} n={n} />
        <time>{ago(n.updated)}</time>
      </div>
    </article>
  )
}
export default function Home({ a }: { a: Actions }) {
  const { active, space } = a
  const date = new Date()
  const visible = (label: string) => !space.hidden?.includes(label)
  const pinned = active.filter((n) => n.pinned)
  const recent = active.filter((n) => !n.pinned)
  const activeOrder = new Map(active.map((n, index) => [n, index]))
  const notesByTag = new Map<string, Note[]>()
  for (const note of active) {
    for (const tag of new Set(note.tags)) {
      const tagged = notesByTag.get(tag)
      if (tagged) tagged.push(note)
      else notesByTag.set(tag, [note])
    }
  }
  let first: Note | undefined
  let other: Note | undefined
  for (const note of recent) {
    let match: Note | undefined
    let matchOrder = Infinity
    for (const tag of new Set(note.tags)) {
      for (const candidate of notesByTag.get(tag) || []) {
        const order = activeOrder.get(candidate) ?? Infinity
        if (order >= matchOrder) break
        if (
          candidate.id === note.id ||
          candidate.links.includes(note.id) ||
          note.links.includes(candidate.id)
        )
          continue
        match = candidate
        matchOrder = order
        break
      }
    }
    if (match) {
      first = note
      other = match
      break
    }
  }
  const shared = first?.tags.find((t) => other?.tags.includes(t))
  return (
    <>
      <div className="scenery" />
      <div className="hero">
        <div className="date">
          <CalendarDays size="1rem" />
          {date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          {!space.goal && (
            <button className="setup-link" onClick={() => a.show({ kind: 'Make it yours' })}>
              Personalize
            </button>
          )}
        </div>
        <h1>
          Good {date.getHours() < 12 ? 'morning' : date.getHours() < 18 ? 'afternoon' : 'evening'}
          {space.name.trim() ? ', ' + space.name.trim().split(' ')[0] : ''}.
        </h1>
        <Capture a={a} />
      </div>
      {visible('Pinned') && !!pinned.length && (
        <section>
          <div className="row sectionHead">
            <h2>
              <Pin />
              Pinned
            </h2>
            <button className="sub" onClick={() => a.go('All Notes', 'pinned')}>
              View all <ArrowRight />
            </button>
          </div>
          <div className="cards">
            {pinned.slice(0, 3).map((n) => (
              <NoteCard key={n.id} n={n} a={a} />
            ))}
          </div>
        </section>
      )}
      <section className="lower">
        <div className="min-w-0">
          {visible('Recent notes') && (
            <>
              <div className="row sectionHead">
                <h2>
                  <Clock3 />
                  Recent notes
                </h2>
                <button className="sub" onClick={() => a.go('All Notes')}>
                  View all <ArrowRight />
                </button>
              </div>
              {(recent.length ? recent : active).slice(0, 6).map((n) => (
                <button className="recent" key={n.id} onClick={() => a.open(n)}>
                  <FileText />
                  <span className="line-clamp-2 min-w-0 wrap-break-word">{title(n)}</span>
                  <Category n={n} a={a} />
                  <time>{ago(n.updated)}</time>
                </button>
              ))}
              {!active.length && (
                <p className="empty">
                  Your notes will appear here. Capture a thought above to begin.
                </p>
              )}
            </>
          )}
          <Review a={a} />{' '}
        </div>
        <div>
          {visible('Space insight') && (
            <div className="insight">
              <div className="row">
                <h2>
                  <Orbit />
                  Space insight
                </h2>
                <button title="Knowledge Graph" onClick={() => a.go('Knowledge Graph')}>
                  <ArrowUpRight />
                </button>
              </div>
              {first && other ? (
                <>
                  <p>
                    <button onClick={() => a.open(first)}>{title(first)}</button> and{' '}
                    <button onClick={() => a.open(other)}>{title(other)}</button> both explore{' '}
                    <strong>{shared}</strong>.
                  </p>
                  <button
                    className="sub"
                    onClick={() => {
                      a.patch(first.id, { links: [...first.links, other.id] })
                      a.notify('Notes connected')
                    }}
                  >
                    Connect notes <ArrowRight />
                  </button>
                </>
              ) : (
                <p>Tag related notes to discover new connections here.</p>
              )}
              <svg viewBox="0 0 150 95" aria-hidden="true">
                <path
                  pathLength="1"
                  d="M8 90 36 55 85 69 118 20 146 53 85 69 64 12 36 55 55 97 M64 12 118 20 150 5 M85 69 117 95"
                  stroke="currentColor"
                  fill="none"
                />
                {[
                  [8, 90],
                  [36, 55],
                  [85, 69],
                  [118, 20],
                  [146, 53],
                  [64, 12],
                ].map(([x, y], i) => (
                  <circle key={x} cx={x} cy={y} r={i % 2 ? 5 : 3} fill="currentColor" />
                ))}
              </svg>
            </div>
          )}
          <div className="row sectionHead mt-7">
            <h2>Collections</h2>
            <button
              className="icon"
              title="New collection"
              onClick={() => a.show({ kind: 'New collection' })}
            >
              <Plus />
            </button>
          </div>
          {space.collections.map((c) => (
            <button key={c.id} className="choice" onClick={() => a.go('Collection', c.id)}>
              <Mark c={c} />
              {c.name}
              <small className="ml-auto">
                {active.filter((x) => x.collection === c.id).length}
              </small>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
