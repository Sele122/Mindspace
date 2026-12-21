import Dialog from './Dialog'
import { Inbox, Trash2 } from 'lucide-react'
import { icons, Mark, Welcome, InboxView, Trash } from './Tools'
import { useCloud } from './Cloud'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import { get, set } from 'idb-keyval'
import {
  House,
  Files,
  FolderClosed,
  Orbit,
  Archive,
  Settings,
  PanelLeft,
  Plus,
  Search,
  Moon,
  Sun,
  CheckCheck,
  LoaderCircle,
  X,
  ChevronDown,
  Menu,
  TriangleAlert,
  Folder,
  Waypoints,
} from 'lucide-react'
import { type Note, type Collection, type Space, clean, colors, sample, uid, title } from './data'
import { workspaceKey } from '@/lib/access'
import Home, { Capture } from './Home'
import Library, { Collections, Preferences } from './Library'
const Editor = lazy(() => import('./Editor'))
const Graph = lazy(() => import('./Graph'))
import Companion from './Companion'
const nav = {
  Home: House,
  Inbox,
  'All Notes': Files,
  Collections: FolderClosed,
  'Knowledge Graph': Waypoints,
  'AI Companion': Orbit,
  Archive,
  Trash: Trash2,
  Settings,
}
type Page = keyof typeof nav | 'Note' | 'Collection'
type Route = { page: Page; id?: string }
type Modal = {
  kind:
    | 'Quick Capture'
    | 'Search'
    | 'New collection'
    | 'Edit collection'
    | 'Connect note'
    | 'Make it yours'
    | 'Confirm'
  id?: string
  message?: string
  run?: () => void
  action?: string
}
export default function App() {
  const [space, put] = useState<Space>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    Promise.resolve()
      .then(() => get<Space>(workspaceKey))
      .then((v) =>
        put(
          v
            ? { ...v, trash: (v.trash || []).filter((n) => Date.now() - n.deleted < 30 * 86400000) }
            : sample(),
        ),
      )
      .catch(() => fail(true))
  }, [])
  return space ? (
    <Workspace memoryOnly={failed} space={space} put={put} />
  ) : (
    <div className="h-screen grid place-content-center text-center">
      {failed ? (
        <>
          <p>We couldn’t open your saved notes. They haven’t been changed.</p>
          <button onClick={() => put(sample())}>Continue without saving</button>
        </>
      ) : (
        'Opening Mindspace…'
      )}
    </div>
  )
}
export type Actions = {
  cloud: ReturnType<typeof useCloud>
  space: Space
  active: Note[]
  update: (p: Partial<Space>) => void
  patch: (id: string, p: Partial<Note>) => void
  go: (page: Page, id?: string) => void
  open: (n: Note) => void
  create: (n: Note, edit?: boolean) => void
  show: (m: Modal | null) => void
  confirm: (message: string, action: string, run: () => void) => void
  notify: (v: string) => void
  remove: (ids: string[]) => void
  back: () => void
}
function Workspace({
  space,
  put,
  memoryOnly,
}: {
  memoryOnly: boolean
  space: Space
  put: (s: Space) => void
}) {
  const [stack, route] = useState<Route[]>([{ page: 'Home' }])
  const { page, id } = stack.at(-1)!
  const [modal, show] = useState<Modal | null>(null)
  const [collapsed, collapse] = useState(false),
    [mobile, drawer] = useState(false),
    [fold, foldSet] = useState(false)
  const [status, save] = useState('Saving…'),
    [toast, notify] = useState('')
  const [retry, retrySave] = useState(0)
  const cloud = useCloud(space, put, !modal && page === 'Home' && !mobile)
  const { name, dark, notes, collections } = space
  const active = notes.filter((n) => !n.archived).sort((a, b) => b.updated - a.updated)
  const current = notes.find((n) => n.id === id),
    col = collections.find((c) => c.id === id)
  useEffect(() => {
    if (memoryOnly) {
      save('Not saving')
      return
    }
    let live = true
    save('Saving…')
    Promise.resolve()
      .then(() => set(workspaceKey, space))
      .then(() => {
        if (live) save('Saved on this device')
      })
      .catch(() => {
        if (live) save('Save failed')
      })
    return () => {
      live = false
    }
  }, [space, retry])
  useEffect(() => {
    const t = setTimeout(() => notify(''), 2600)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') drawer(false)
      if (
        !(e.metaKey || e.ctrlKey) ||
        e.altKey ||
        e.shiftKey ||
        e.repeat ||
        e.isComposing ||
        !['k', 'j'].includes(e.key.toLowerCase())
      )
        return
      e.preventDefault()
      if (modal || document.querySelector('dialog[open]')) return
      drawer(false)
      show({ kind: e.key.toLowerCase() === 'k' ? 'Search' : 'Quick Capture' })
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [modal])
  useEffect(() => {
    window.scrollTo(0, 0)
    drawer(false)
    show(null)
  }, [stack])
  useEffect(() => {
    const compact = window.matchMedia('(max-width: 65.625rem)')
    const resetDrawer = () => drawer(false)
    compact.addEventListener('change', resetDrawer)
    return () => compact.removeEventListener('change', resetDrawer)
  }, [])
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const selection = new URLSearchParams(location.hash.slice(1)).get('clip')
    if (selection || q.has('capture') || q.has('url') || q.has('text')) {
      const clip = [selection, q.get('title'), q.get('text'), q.get('url')]
        .filter(Boolean)
        .join('\n')
      show({ kind: 'Quick Capture', message: clip })
      const timer = setTimeout(() => history.replaceState(history.state, '', location.pathname), 0)
      return () => clearTimeout(timer)
    }
  }, [])
  const lastRevision = useRef(new Map<string, number>())
  const update = (p: Partial<Space>) => put({ ...space, ...p })
  const patch = (id: string, p: Partial<Note>) =>
    update({
      notes: notes.map((n) => {
        if (n.id !== id) return n
        const now = Date.now()
        let history = n.history || []
        if (
          (p.title !== undefined || p.body !== undefined) &&
          (n.title || n.body) &&
          (!lastRevision.current.has(id) ||
            now - lastRevision.current.get(id)! > 60000 ||
            p.history)
        ) {
          lastRevision.current.set(id, now)
          history = [{ title: n.title, body: n.body, updated: n.updated }, ...history].slice(0, 20)
        }
        return { ...n, ...p, history, updated: now }
      }),
    })
  const go = (page: Page, id?: string) => route([{ page, id }])
  const open = (n: Note) => route([...stack, { page: 'Note', id: n.id }])
  const back = () => route(stack.length > 1 ? stack.slice(0, -1) : [{ page: 'Home' }])
  function create(n: Note, edit = false) {
    update({ notes: [n, ...notes] })
    show(null)
    if (edit) open(n)
    else notify('Note captured')
  }
  const confirm = (message: string, action: string, run: () => void) =>
    show({ kind: 'Confirm', action, message, run })
  function remove(ids: string[]) {
    confirm(
      `Move ${ids.length === 1 ? '“' + title(notes.find((n) => n.id === ids[0])!) + '”' : ids.length + ' notes'} to Trash for 30 days?`,
      'Move to Trash',
      () => {
        put(
          clean({
            ...space,
            trash: [
              ...notes
                .filter((n) => ids.includes(n.id))
                .map((n) => ({ ...n, deleted: Date.now() })),
              ...(space.trash || []),
            ],
            notes: notes.filter((n) => !ids.includes(n.id)),
          }),
        )
        route(stack.filter((r) => !ids.includes(r.id || '')))
        notify('Moved to Trash')
      },
    )
  }
  const a: Actions = {
    cloud,
    space,
    active,
    update,
    patch,
    go,
    open,
    create,
    show,
    confirm,
    notify,
    remove,
    back,
  }
  const quick = () => {
    drawer(false)
    show({ kind: 'Quick Capture' })
  }
  const search = () => {
    drawer(false)
    show({ kind: 'Search' })
  }
  const section = page === 'Collection' ? 'Collections' : page === 'Note' ? 'All Notes' : page
  return (
    <div
      data-theme={space.theme}
      className={`app ${dark ? 'dark' : ''} ${collapsed ? 'collapsed' : ''} ${mobile ? 'drawer' : ''}`}
    >
      <button
        aria-label="Close sidebar"
        className="shade"
        tabIndex={-1}
        onClick={() => drawer(false)}
      />
      <aside id="sidebar">
        <div className="brand">
          <svg width="35" height="35" viewBox="0 0 40 40" fill="currentColor" aria-hidden>
            <path d="M20 1Q10 11 20 22Q30 11 20 1Z" />
            <path d="M4 8Q15 10 18 25Q5 22 4 8ZM36 8Q25 10 22 25Q35 22 36 8Z" />
            <path d="M1 20Q8 26 19 28V38Q12 33 1 32ZM39 20Q32 26 21 28V38Q28 33 39 32Z" />
          </svg>
          Mindspace
          <button className="mobile icon ml-auto" onClick={() => drawer(false)} aria-label="Close">
            <X />
          </button>
        </div>
        <button className="primary quick" onClick={quick}>
          <Plus />
          Quick Capture
        </button>
        <button className="side searchSide" onClick={search}>
          <Search />
          Search
        </button>
        <nav>
          {(Object.keys(nav) as (keyof typeof nav)[]).slice(0, -1).map((p) => {
            const Icon = nav[p]
            return (
              <button
                key={p}
                className={`side ${section === p ? 'active' : ''}`}
                aria-current={section === p ? 'page' : undefined}
                onClick={() => go(p)}
              >
                <Icon className={p === 'AI Companion' ? 'violet' : ''} />
                {p}
              </button>
            )
          })}
        </nav>
        <div className="row sideLabel">
          <button onClick={() => foldSet(!fold)} aria-expanded={!fold} aria-controls="folders">
            Collections
            <ChevronDown size="0.875rem" className={fold ? '-rotate-90' : ''} />
          </button>
          <button title="New collection" onClick={() => show({ kind: 'New collection' })}>
            <Plus size="1rem" />
          </button>
        </div>
        <div
          id="folders"
          inert={fold}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
            fold ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            {collections.map((c) => (
              <button
                key={c.id}
                className={'side folder ' + (id === c.id ? 'active' : '')}
                onClick={() => go('Collection', c.id)}
              >
                <Mark c={c} />
                <span className="truncate">{c.name}</span>
                <small className="ml-auto">
                  {active.filter((n) => n.collection === c.id).length}
                </small>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-auto pt-6">
          <button
            className={'side ' + (page === 'Settings' ? 'active' : '')}
            onClick={() => go('Settings')}
          >
            <Settings />
            Settings
          </button>
          <button className="profile" onClick={() => go('Settings')}>
            <span className="avatar">
              {(name || 'Me')
                .split(' ')
                .map((t) => t[0])
                .join('')
                .slice(0, 2)}
            </span>
            <span className="truncate text-left">
              {name || 'My profile'}
              <small className="block">Personal workspace</small>
            </span>
            <ChevronDown size="0.9375rem" className="ml-auto" />
          </button>
        </div>
      </aside>
      <main inert={mobile}>
        <header>
          <button
            className="desktop icon"
            aria-controls="sidebar"
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
            title="Toggle sidebar"
          >
            <PanelLeft />
          </button>
          <button
            className="mobile icon"
            onClick={() => drawer(true)}
            aria-label="Menu"
            aria-controls="sidebar"
            aria-expanded={mobile}
          >
            <Menu />
          </button>
          <i />
          <button className="min-w-0 text-left sm:shrink-0" onClick={() => go(section)}>
            {section}
          </button>
          {(col || current) && (
            <span className="truncate muted max-sm:hidden">/　{col?.name || title(current!)}</span>
          )}
          <div className="desktop ml-auto" />
          <button onClick={search} title="Search" className="icon mobile ml-auto">
            <Search />
          </button>
          {memoryOnly ? (
            <small>Not saving</small>
          ) : status === 'Save failed' ? (
            <button className="danger" onClick={() => retrySave(retry + 1)}>
              <TriangleAlert /> Save failed · Retry
            </button>
          ) : (
            <small className={'flex items-center gap-2 ' + (!current ? 'desktop' : '')}>
              {status === 'Saving…' ? (
                <LoaderCircle size="1rem" className="motion-safe:animate-spin" />
              ) : (
                <CheckCheck size="1rem" />
              )}
              {cloud.conflict ? (
                'Choose a copy in Settings'
              ) : cloud.base && cloud.message ? (
                'Check Settings for updates'
              ) : (
                <span className="max-[30rem]:sr-only">{status}</span>
              )}
            </small>
          )}
          <i />
          <div className="theme-switch" role="group" aria-label="Appearance">
            <button title="Light mode" aria-pressed={!dark} onClick={() => update({ dark: false })}>
              <Sun size="1rem" />
              <span>Light</span>
            </button>
            <button title="Dark mode" aria-pressed={dark} onClick={() => update({ dark: true })}>
              <Moon size="1rem" />
              <span>Dark</span>
            </button>
          </div>
        </header>
        <div className="workspace" key={page + id}>
          <Suspense fallback={<p role="status">Opening {page.toLowerCase()}…</p>}>
            {page === 'Inbox' ? (
              <InboxView a={a} />
            ) : page === 'Trash' ? (
              <Trash a={a} />
            ) : page === 'Home' ? (
              <Home a={a} />
            ) : current ? (
              <Editor a={a} note={current} />
            ) : page === 'Collections' ? (
              <Collections a={a} />
            ) : page === 'Settings' ? (
              <Preferences a={a} />
            ) : page === 'Knowledge Graph' ? (
              <Graph a={a} />
            ) : page === 'AI Companion' ? (
              <Companion a={a} />
            ) : (
              <Library pinned={id === 'pinned'} a={a} col={col} archive={page === 'Archive'} />
            )}
          </Suspense>
        </div>
      </main>
      {!current && (
        <div className="mobile-dock" role="navigation" aria-label="Mobile workspace" inert={mobile}>
          <button aria-current={page === 'Home' ? 'page' : undefined} onClick={() => go('Home')}>
            <House />
            Home
          </button>
          <button
            aria-current={page === 'All Notes' ? 'page' : undefined}
            onClick={() => go('All Notes')}
          >
            <Files />
            Notes
          </button>
          <button className="primary" aria-label="Quick Capture" onClick={quick}>
            <Plus />
          </button>
          <button onClick={search}>
            <Search />
            Search
          </button>
          <button
            onClick={() => drawer(true)}
            aria-controls="sidebar"
            aria-expanded={mobile}
            aria-current={page !== 'Home' && page !== 'All Notes' ? 'page' : undefined}
          >
            <Menu />
            More
          </button>
        </div>
      )}
      {modal && (
        <Dialog key={modal.kind} label={modal.kind} close={() => show(null)}>
          {modal.kind === 'Make it yours' ? (
            <Welcome a={a} />
          ) : modal.kind === 'Quick Capture' ? (
            <Capture a={a} clip={modal.message} full initial={col?.id} />
          ) : modal.kind === 'Search' ? (
            <Library a={a} search />
          ) : modal.kind === 'Confirm' ? (
            <>
              <p>{modal.message}</p>
              <div className="flex justify-end gap-4 mt-6">
                <button onClick={() => show(null)}>Cancel</button>
                <button
                  className="primary destructive"
                  onClick={() => {
                    show(null)
                    modal.run?.()
                  }}
                >
                  {modal.action}
                </button>
              </div>
            </>
          ) : modal.kind === 'Connect note' ? (
            <Picker a={a} source={notes.find((n) => n.id === modal.id)!} />
          ) : (
            <CollectionForm a={a} col={collections.find((c) => c.id === modal.id)} />
          )}
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
function Picker({ a, source }: { a: Actions; source: Note }) {
  const [q, set] = useState('')
  const choices = a.active.filter(
    (n) =>
      n.id !== source.id &&
      !source.links.includes(n.id) &&
      !n.links.includes(source.id) &&
      title(n).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <input
        data-focus
        className="field w-full"
        placeholder="Find a note…"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {choices.map((n) => (
        <button
          className="choice"
          key={n.id}
          onClick={() => {
            a.patch(source.id, { links: [...source.links, n.id] })
            a.show(null)
            a.notify('Notes connected')
          }}
        >
          {title(n)}
        </button>
      ))}
      {!choices.length && <p className="empty">No other unconnected notes found.</p>}
    </>
  )
}
function CollectionForm({ a, col }: { a: Actions; col?: Collection }) {
  const [icon, change] = useState<Collection['icon']>(col?.icon || 'Folder')
  const [color, pick] = useState(col?.color || colors[a.space.collections.length % colors.length])
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const c = {
          name: String(f.get('name')).trim(),
          description: String(f.get('description')),
          color,
          icon,
          created: col?.created ?? Date.now(),
          id: col?.id ?? uid(),
        }
        a.update({
          collections: col
            ? a.space.collections.map((x) => (x.id === c.id ? c : x))
            : [...a.space.collections, c],
        })
        a.show(null)
        a.go('Collection', c.id)
      }}
    >
      <input
        data-focus
        name="name"
        className="field"
        required
        pattern=".*\S.*"
        placeholder="Collection name"
        defaultValue={col?.name}
      />
      <textarea
        className="field"
        name="description"
        placeholder="Description"
        defaultValue={col?.description}
      />
      <div className="flex gap-3">
        {Object.entries(icons).map(([k, I]) => (
          <button
            type="button"
            title={k}
            className={'icon ' + (icon === k ? 'selected' : '')}
            key={k}
            onClick={() => change(k as Collection['icon'])}
          >
            <I />
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        {colors.map((x, i) => (
          <button
            aria-label={'Color ' + (i + 1)}
            key={x}
            type="button"
            style={{
              background: x,
              outline: color === x ? '2px solid currentColor' : '',
              outlineOffset: 3,
            }}
            className="size-6 rounded-full"
            onClick={() => pick(x)}
          />
        ))}
      </div>
      <button className="primary justify-center">
        {col ? 'Save changes' : 'Create collection'}
      </button>
    </form>
  )
}
