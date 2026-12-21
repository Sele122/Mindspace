import { useState } from 'react'
import { BookOpen, Check, ChevronDown, FileText, Search, SlidersHorizontal, X } from 'lucide-react'
import type { Actions } from './App'
import Dialog from './Dialog'
import { ago, plain, title, type Note } from './data'

const countLabel = (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`
export default function NotePicker({
  a,
  notes,
  custom,
  limit,
  onSelect,
}: {
  a: Actions
  notes: Note[]
  custom: boolean
  limit: number
  onSelect: (ids: string[]) => void
}) {
  const [draft, setDraft] = useState<string[] | null>(null)
  const [query, search] = useState(''),
    [collection, filter] = useState('')
  const groups = new Map(a.space.collections.map((c) => [c.id, c]))
  const limited = a.active.length > limit
  const label = custom
    ? `${countLabel(notes.length)} selected`
    : limited
      ? `${limit} most recent notes`
      : `All notes (${notes.length})`
  const q = query.trim().toLowerCase()
  const visible = draft
    ? (custom ? [...notes, ...a.active.filter((n) => !notes.includes(n))] : a.active).filter(
        (n) => {
          if (collection && n.collection !== collection) return false
          return !q || [title(n), ...n.tags, plain(n)].some((t) => t.toLowerCase().includes(q))
        },
      )
    : []
  function open() {
    search('')
    filter('')
    setDraft(custom ? notes.map((n) => n.id) : [])
  }
  function apply(ids: string[]) {
    onSelect(ids)
    setDraft(null)
  }
  const reset = limited ? `Use latest ${limit}` : 'Use all notes'
  return (
    <div className="note-scope">
      <div className="row">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--lavender)] text-[var(--violet)]">
            <BookOpen size="1.3125rem" />
          </span>
          <div className="min-w-0">
            <div className="text-xs muted mb-0.5">Notes for this conversation</div>
            <div className="font-semibold text-base" aria-live="polite">
              {notes.length ? label : 'No notes yet'}
            </div>
          </div>
        </div>
        {a.active.length ? (
          <button className="scope-edit" onClick={open} aria-haspopup="dialog">
            <SlidersHorizontal size="0.9375rem" />
            {custom ? 'Edit selection' : 'Choose notes'}
          </button>
        ) : (
          <button className="field" onClick={() => a.show({ kind: 'Quick Capture' })}>
            Add a note
          </button>
        )}
      </div>
      {notes.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4 items-center">
          {notes.slice(0, 3).map((n) => (
            <span key={n.id} className="note-token" title={title(n)}>
              <b
                className="size-2 shrink-0 rounded-full"
                style={{ background: groups.get(n.collection)?.color || 'var(--muted)' }}
              />
              <span className="truncate">{title(n)}</span>
              {custom && notes.length > 1 && (
                <button
                  aria-label={`Remove ${title(n)} from this conversation`}
                  onClick={() => onSelect(notes.filter((m) => m.id !== n.id).map((m) => m.id))}
                >
                  <X size="0.875rem" />
                </button>
              )}
            </span>
          ))}
          {notes.length > 3 && (
            <button
              className="text-xs font-medium muted p-1"
              onClick={() => {
                open()
                setDraft(notes.map((n) => n.id))
              }}
            >
              +{notes.length - 3} more
            </button>
          )}
          {custom && (
            <button className="ml-auto violet text-xs font-medium py-1" onClick={() => apply([])}>
              {reset}
            </button>
          )}
        </div>
      )}
      {draft && (
        <Dialog label="Choose notes" close={() => setDraft(null)}>
          <div className="flex flex-wrap gap-2 mb-3">
            <label className="field flex flex-1 gap-2 min-w-40 items-center">
              <Search size="1rem" className="muted" />
              <input
                data-focus
                type="search"
                className="w-full"
                placeholder="Search notes or tags"
                aria-label="Search notes or tags"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label className="field relative flex items-center gap-2 max-w-full sm:max-w-48">
              <span className="truncate">{groups.get(collection)?.name || 'All collections'}</span>
              <ChevronDown size="0.875rem" />
              <select
                className="absolute inset-0 w-full opacity-0"
                value={collection}
                aria-label="Filter by collection"
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">All collections</option>
                {a.space.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="row flex-wrap mb-2 min-h-8 text-sm">
            <span className="muted" role="status">
              {draft.length} selected{limited ? ` · Choose up to ${limit}` : ''}
            </span>
            {draft.length > 0 && (
              <button className="violet font-medium" onClick={() => setDraft([])}>
                Clear selection
              </button>
            )}
          </div>
          <div
            className="max-h-[min(42dvh,360px)] overflow-y-auto overscroll-contain grid gap-1 pr-1"
            role="group"
            aria-label="Available notes"
          >
            {visible.map((n) => {
              const checked = draft.includes(n.id),
                group = groups.get(n.collection)
              return (
                <label key={n.id} className="note-option">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && draft.length >= limit}
                    className="sr-only"
                    onChange={() =>
                      setDraft(checked ? draft.filter((id) => id !== n.id) : [...draft, n.id])
                    }
                  />
                  <FileText size="1.125rem" className="muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{title(n)}</span>
                    <span className="flex items-center gap-1.5 text-xs muted mt-0.5">
                      <b
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: group?.color || 'var(--muted)' }}
                      />
                      <span className="truncate">{group?.name || 'Inbox'}</span> · {ago(n.updated)}
                    </span>
                  </span>
                  <span className="note-check">{checked && <Check size="0.875rem" />}</span>
                </label>
              )
            })}
            {!visible.length && (
              <div className="py-8 text-center">
                <p>No notes match your search.</p>
                <button
                  className="mx-auto mt-2 violet"
                  onClick={() => {
                    search('')
                    filter('')
                  }}
                >
                  Show all notes
                </button>
              </div>
            )}
          </div>
          <div className="row wrap pt-4 mt-3 border-t border-[var(--line)]">
            <button className="sub" onClick={() => apply([])}>
              {reset}
            </button>
            <button
              className="primary ml-auto"
              disabled={!draft.length || draft.length > limit}
              onClick={() => apply(draft)}
            >
              {draft.length ? `Use ${countLabel(draft.length)}` : 'Select notes'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
