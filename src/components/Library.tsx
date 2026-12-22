import Clipper from './Clipper'
import { Commands, Mark, PreferencesExtra } from './Tools'
import Select from './Select'
import { useState } from 'react'
import {
  Plus,
  Pin,
  Trash2,
  Archive,
  ArchiveRestore,
  Folder,
  LayoutGrid,
  List,
  Pencil,
  ArrowLeft,
  Search,
  Download,
  Upload,
  FileText,
} from 'lucide-react'
import type { Actions } from './App'
import { type Collection, clean, isTextSize, parseBackup, newNote, plain, title, ago } from './data'
import { Category } from './Home'
export default function Library({
  a,
  col,
  archive = false,
  search = false,
  pinned = false,
}: {
  a: Actions
  col?: Collection
  archive?: boolean
  search?: boolean
  pinned?: boolean
}) {
  const { notes, collections, recent } = a.space
  const [query, type] = useState(''),
    [grid, layout] = useState(false),
    [sort, order] = useState('updated'),
    [tag, filter] = useState(''),
    [collection, choose] = useState(col?.id || ''),
    [pin, only] = useState(pinned),
    [selection, select] = useState<string[]>([])
  const q = query.trim().toLowerCase()
  const matches = (s: string) => s.toLowerCase().includes(q)
  const source = notes.filter((n) => search || n.archived === archive)
  const filtered = source
    .filter(
      (n) =>
        (!tag || n.tags.includes(tag)) &&
        (!collection || n.collection === collection) &&
        (!pin || n.pinned) &&
        [
          title(n),
          plain(n),
          ...n.tags,
          collections.find((c) => c.id === n.collection)?.name || '',
        ].some(matches),
    )
    .sort((a, b) =>
      sort === 'title'
        ? title(a).localeCompare(title(b))
        : sort === 'created'
          ? b.created - a.created
          : b.updated - a.updated,
    )
  const ids = filtered.filter((n) => selection.includes(n.id)).map((n) => n.id)
  function remember() {
    if (q) a.update({ recent: [query, ...recent.filter((x) => x !== query)].slice(0, 5) })
  }
  function bulk(values: { collection?: string; archived?: boolean }) {
    a.update({
      notes: notes.map((n) => (ids.includes(n.id) ? { ...n, ...values, updated: Date.now() } : n)),
    })
    select([])
    a.notify('Notes updated')
  }
  return (
    <>
      {!search && (
        <>
          {col && (
            <button className="sub mb-5" onClick={() => a.go('Collections')}>
              <ArrowLeft />
              Collections
            </button>
          )}
          <div className="row wrap">
            <h1>{col?.name || (archive ? 'Archive' : 'All Notes')}</h1>
            <div className="flex items-center gap-2">
              {col && (
                <>
                  <button
                    className="icon"
                    title="Edit collection"
                    onClick={() => a.show({ kind: 'Edit collection', id: col.id })}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="Delete collection"
                    className="icon danger"
                    onClick={() =>
                      a.confirm(
                        'Delete this collection? Its notes will stay in All Notes.',
                        'Delete',
                        () => {
                          a.update(
                            clean({
                              ...a.space,
                              collections: collections.filter((c) => c !== col),
                            }),
                          )
                          a.go('Collections')
                        },
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                </>
              )}
              {!archive && (
                <button
                  className="primary"
                  onClick={() => a.create(newNote('', '', collection), true)}
                >
                  <Plus />
                  New note
                </button>
              )}
            </div>
          </div>
          {col && (
            <p className="mt-2">
              {col.description} · {a.active.filter((n) => n.collection === col.id).length} notes
            </p>
          )}
        </>
      )}
      <div className={`@container mb-5 ${search ? '' : 'mt-5 sm:mt-7'}`}>
        <div className="grid grid-cols-2 items-center gap-2 @min-[34rem]:flex @min-[34rem]:flex-wrap">
          <div className="field col-span-2 flex min-w-0 items-center gap-2 @min-[34rem]:flex-[1_0_100%] @min-[46rem]:basis-44">
            <Search />
            <input
              data-focus
              className="w-full min-w-0"
              type="search"
              value={query}
              onChange={(e) => type(e.target.value)}
              placeholder={search ? 'Search your workspace…' : 'Search notes…'}
              onKeyDown={(e) => {
                if (e.key === 'Enter') remember()
              }}
            />
          </div>
          {!col && (
            <Select
              className="min-w-0 @min-[34rem]:flex-1 @min-[46rem]:flex-none @min-[46rem]:max-w-44"
              aria-label="Collection"
              value={collection}
              onChange={choose}
              options={[
                { value: '', label: 'All collections' },
                ...collections.map((c) => ({ value: c.id, label: c.name, color: c.color })),
              ]}
            />
          )}
          <Select
            className={`min-w-0 @min-[34rem]:flex-1 @min-[46rem]:flex-none @min-[46rem]:max-w-36 ${col ? 'col-span-2' : ''}`}
            value={tag}
            aria-label="Tag"
            onChange={filter}
            options={[
              { value: '', label: 'All tags' },
              ...Array.from(new Set(source.flatMap((n) => n.tags))).map((t) => ({
                value: t,
                label: t,
              })),
            ]}
          />
          {!search && (
            <>
              <Select
                className="min-w-0 @min-[34rem]:flex-1 @min-[46rem]:flex-none"
                aria-label="Sort"
                value={sort}
                onChange={order}
                options={[
                  { value: 'updated', label: 'Last edited' },
                  { value: 'created', label: 'Date created' },
                  { value: 'title', label: 'Title' },
                ]}
              />
              <div className="flex justify-end gap-1.5">
                <button
                  className={'icon ' + (pin ? 'selected' : '')}
                  aria-pressed={pin}
                  title="Pinned only"
                  onClick={() => only(!pin)}
                >
                  <Pin />
                </button>
                <button
                  className="icon"
                  title={grid ? 'List view' : 'Grid view'}
                  onClick={() => layout(!grid)}
                >
                  {grid ? <List /> : <LayoutGrid />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {search && <Commands a={a} q={q} />}
      {!!ids.length && (
        <div className="flex gap-3 flex-wrap items-center mb-4">
          <button onClick={() => select([])}>{ids.length} selected ×</button>
          <Select
            aria-label="Move selected"
            value="move"
            placeholder="Move to…"
            onChange={(value) => bulk({ collection: value })}
            options={[
              { value: '', label: 'Inbox' },
              ...collections.map((c) => ({ value: c.id, label: c.name, color: c.color })),
            ]}
          />
          <button onClick={() => bulk({ archived: !archive })}>
            {archive ? 'Restore' : 'Archive'}
          </button>
          <button className="danger" onClick={() => a.remove(ids)}>
            Delete
          </button>
        </div>
      )}
      {search && !q && !!recent.length && (
        <div className="flex items-center gap-2 flex-wrap mb-5">
          Recent:
          {recent.map((r) => (
            <button className="chip" key={r} onClick={() => type(r)}>
              {r}
            </button>
          ))}
        </div>
      )}
      {search &&
        q &&
        collections
          .filter((c) => matches(c.name))
          .map((c) => (
            <button
              className="choice"
              key={c.id}
              onClick={() => {
                remember()
                a.go('Collection', c.id)
              }}
            >
              <Folder color={c.color} />
              {c.name}
            </button>
          ))}
      <div className={grid ? 'cards' : ''}>
        {filtered.map((n) => {
          const text = plain(n)
          const start = Math.max(0, text.toLowerCase().indexOf(q) - 30)
          return (
            <article key={n.id} className={'libraryItem ' + (grid ? 'card gridItem' : '')}>
              <div className="flex items-center gap-2">
                {!search && (
                  <input
                    type="checkbox"
                    aria-label={'Select ' + title(n)}
                    checked={ids.includes(n.id)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...selection, n.id]
                          : selection.filter((i) => i !== n.id),
                      )
                    }
                  />
                )}
                {n.archived ? <Archive /> : <FileText />}
                {n.pinned && <Pin size="0.875rem" />}
              </div>
              <button
                className="block text-left min-w-0 flex-1"
                onClick={() => {
                  remember()
                  a.open(n)
                }}
              >
                <h3 className="line-clamp-2">{title(n)}</h3>
                <p className={grid ? 'line-clamp-2' : 'truncate'}>
                  {start ? '…' : ''}
                  {text.slice(start) || 'Empty note'}
                </p>
                <div className="flex gap-3 flex-wrap mt-2 items-center">
                  <Category n={n} a={a} />
                  {n.tags.map((t) => (
                    <small key={t}>#{t}</small>
                  ))}
                  {n.sample && <small className="chip">Sample</small>}
                  <time>{ago(sort === 'created' ? n.created : n.updated)}</time>
                </div>
              </button>
              {archive && !search && (
                <div className="flex">
                  <button
                    className="icon"
                    title="Restore"
                    onClick={() => {
                      a.patch(n.id, { archived: false })
                      a.notify('Restored')
                    }}
                  >
                    <ArchiveRestore />
                  </button>
                  <button
                    className="icon danger"
                    title="Move to Trash"
                    onClick={() => a.remove([n.id])}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
            </article>
          )
        })}
      </div>
      {!filtered.length && (
        <div className="empty">
          {q || tag || pin || (!col && collection)
            ? 'No matching notes. Try another search or filter.'
            : archive
              ? 'Your archive is empty.'
              : 'No notes yet. Capture your first thought to get started.'}
        </div>
      )}
    </>
  )
}
export function Collections({ a }: { a: Actions }) {
  return (
    <>
      <div className="row wrap mb-8">
        <h1>Collections</h1>
        <button className="primary" onClick={() => a.show({ kind: 'New collection' })}>
          <Plus />
          New collection
        </button>
      </div>
      <div className="cards">
        {a.space.collections.map((c) => (
          <button
            key={c.id}
            className="card flex-col items-start gap-0 text-left"
            onClick={() => a.go('Collection', c.id)}
          >
            <Mark size={26} c={c} />
            <h3>{c.name}</h3>
            <p>{c.description}</p>
            <small className="mt-auto pt-3">
              {a.active.filter((n) => n.collection === c.id).length} notes{' '}
              {c.sample ? '· Sample' : ''}
            </small>
          </button>
        ))}
      </div>
      {!a.space.collections.length && (
        <p className="empty">Create a collection to gather notes around a topic.</p>
      )}
    </>
  )
}
export function Preferences({ a }: { a: Actions }) {
  const s = a.space
  const [error, set] = useState('')
  function changeTextSize(value: string) {
    if (!isTextSize(value)) throw new Error(`Unsupported text size: ${value}`)
    a.update({ textSize: value, large: value === 'large' })
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'mindspace.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="settings">
      <h1>Settings</h1>
      <PreferencesExtra a={a} />
      <InstallApp />
      <Clipper />
      <section>
        <h2>Workspace</h2>
        <label className="row">
          Your name
          <input
            className="field"
            value={s.name}
            onChange={(e) => a.update({ name: e.target.value })}
          />
        </label>
        <div className="row">
          Appearance
          <button className="field" onClick={() => a.update({ dark: !s.dark })}>
            {s.dark ? 'Dark' : 'Light'} · Switch theme
          </button>
        </div>
      </section>
      <section>
        <h2>Editor</h2>
        <label className="row">
          Use a book-style font
          <input type="checkbox" checked={s.serif} onChange={() => a.update({ serif: !s.serif })} />
        </label>
        <div className="row">
          <span>Text size</span>
          <Select
            className="w-[54%]"
            aria-label="Text size"
            value={s.textSize || 'standard'}
            onChange={changeTextSize}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'standard', label: 'Standard' },
              { value: 'large', label: 'Large' },
            ]}
          />
        </div>
      </section>
      <section>
        <h2>Notes and backups</h2>
        <p>Download a copy of your notes before clearing this browser or switching devices.</p>
        <div className="flex gap-3 flex-wrap my-5">
          <button className="field" onClick={download}>
            <Download />
            Download backup
          </button>
          <label className="field relative flex gap-2 items-center">
            <Upload />
            Restore from file
            <input
              className="absolute inset-0 opacity-0 w-full cursor-pointer"
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  const backup = parseBackup(await file.text())
                  set('')
                  a.confirm(
                    'Replace your notes, collections and settings with the ones in this backup?',
                    'Replace',
                    () => {
                      a.update(backup)
                      a.notify('Backup restored')
                    },
                  )
                } catch {
                  set('Choose a backup file you downloaded from Mindspace.')
                }
              }}
            />
          </label>
        </div>
        {error && <p className="danger">{error}</p>}
        {(s.notes.some((n) => n.sample) || s.collections.some((c) => c.sample)) && (
          <button
            className="choice"
            onClick={() =>
              a.confirm(
                'Remove sample collections and unedited sample notes? Your notes will be kept.',
                'Remove samples',
                () =>
                  a.update(
                    clean({
                      ...s,
                      notes: s.notes.filter((n) => !n.sample),
                      collections: s.collections.filter((c) => !c.sample),
                    }),
                  ),
              )
            }
          >
            Remove sample content
          </button>
        )}
        <button
          className="choice danger"
          onClick={() =>
            a.confirm(
              'Permanently remove all notes, collections, search history and preferences from this browser?',
              'Clear workspace',
              () => {
                a.update({
                  name: '',
                  dark: false,
                  serif: false,
                  large: false,
                  textSize: 'standard',
                  notes: [],
                  collections: [],
                  recent: [],
                  trash: [],
                  hidden: [],
                  goal: undefined,
                  theme: undefined,
                })
                a.go('Home')
              },
            )
          }
        >
          Clear Mindspace on this device
        </button>
      </section>
      <section>
        <h2>Mindspace</h2>
        <p>Give your thoughts somewhere to grow.</p>
        <a className="mt-3 inline-block underline" href="/about">
          About Mindspace
        </a>
      </section>
    </div>
  )
}
import InstallApp from './InstallApp'
