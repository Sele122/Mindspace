import { HistoryList } from './Tools'
import Select from './Select'
import { Maximize2, Minimize2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import {
  ArrowLeft,
  Archive,
  ArchiveRestore,
  Trash2,
  Pin,
  Ellipsis,
  Heading2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Code,
  Link,
  ImagePlus,
  Plus,
  X,
  Undo,
  Redo,
  Type,
} from 'lucide-react'
import type { Actions } from './App'
import { type Note, title, tags } from './data'
import { readImage } from './Home'
export default function Editor({ a, note: n }: { a: Actions; note: Note }) {
  const [focus, mode] = useState(false)
  const [more, toggle] = useState(false),
    [raw, set] = useState(n.tags.join(', ')),
    [url, link] = useState<string | null>(null),
    [error, fail] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const edit = (p: Partial<Note>) => a.patch(n.id, { ...p, sample: false })
  const latest = useRef(edit)
  latest.current = edit
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      Image.configure({ allowBase64: true }),
    ],
    content: n.body,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => latest.current({ body: editor.getHTML() }),
    editorProps: { attributes: { 'aria-label': 'Note content', role: 'textbox' } },
    autofocus: n.title || n.body ? false : 'end',
  })
  const others = a.active.filter((m) => m.id !== n.id)
  const links = others.filter((m) => n.links.includes(m.id))
  const incoming = others.filter((m) => m.links.includes(n.id))
  const related = others.filter(
    (m) => !links.includes(m) && !incoming.includes(m) && m.tags.some((t) => n.tags.includes(t)),
  )
  if (!editor) return <p>Opening editor…</p>
  const chain = () => editor.chain().focus()
  const tools = [
    { Icon: Type, key: 'paragraph', run: () => chain().setParagraph().run() },
    { Icon: Heading2, key: 'heading', run: () => chain().toggleHeading({ level: 2 }).run() },
    { Icon: Bold, key: 'bold', run: () => chain().toggleBold().run() },
    { Icon: Italic, key: 'italic', run: () => chain().toggleItalic().run() },
    { Icon: Underline, key: 'underline', run: () => chain().toggleUnderline().run() },
    { Icon: List, key: 'bulletList', run: () => chain().toggleBulletList().run() },
    { Icon: ListOrdered, key: 'orderedList', run: () => chain().toggleOrderedList().run() },
    { Icon: Quote, key: 'blockquote', run: () => chain().toggleBlockquote().run() },
    { Icon: Code, key: 'codeBlock', run: () => chain().toggleCodeBlock().run() },
    { Icon: Link, key: 'link', run: () => link(editor.getAttributes('link').href || '') },
    { Icon: ImagePlus, key: 'image', run: () => file.current?.click() },
    { Icon: Undo, key: 'undo', run: () => chain().undo().run() },
    { Icon: Redo, key: 'redo', run: () => chain().redo().run() },
  ]
  return (
    <div className={focus ? 'editor writing' : 'editor'}>
      <div className="flex items-center gap-2 mb-8 relative">
        <button className="sub" onClick={a.back}>
          <ArrowLeft />
          Back
        </button>
        <button
          className="icon"
          title={focus ? 'Exit focus mode' : 'Focus mode'}
          onClick={() => mode(!focus)}
        >
          {focus ? <Minimize2 /> : <Maximize2 />}
        </button>
        <small className="ml-auto">
          {n.sample ? 'Sample note' : ''} {n.archived ? 'Archived' : ''}
        </small>
        <button
          className="icon"
          title={n.pinned ? 'Unpin' : 'Pin'}
          onClick={() => a.patch(n.id, { pinned: !n.pinned })}
        >
          <Pin fill={n.pinned ? 'currentColor' : 'none'} />
        </button>
        <button className="icon" title="More actions" onClick={() => toggle(!more)}>
          <Ellipsis />
        </button>
        {more && (
          <div className="popover">
            <button
              className="choice"
              onClick={() => {
                a.patch(n.id, { archived: !n.archived })
                a.notify(n.archived ? 'Restored' : 'Archived')
                a.back()
              }}
            >
              {n.archived ? <ArchiveRestore /> : <Archive />}
              {n.archived ? 'Restore' : 'Archive'}
            </button>
            <button className="choice danger" onClick={() => a.remove([n.id])}>
              <Trash2 />
              Move to Trash
            </button>
          </div>
        )}
      </div>
      <input
        className="noteTitle"
        placeholder="Untitled note"
        aria-label="Note title"
        value={n.title}
        onChange={(e) => edit({ title: e.target.value })}
      />
      <div className="flex gap-3 flex-wrap my-4">
        <Select
          aria-label="Collection"
          value={n.collection}
          onChange={(value) => edit({ collection: value })}
          options={[
            { value: '', label: 'No collection' },
            ...a.space.collections.map((c) => ({ value: c.id, label: c.name, color: c.color })),
          ]}
        />
        <input
          className="flex-1 min-w-36"
          aria-label="Tags"
          placeholder="Add tags, separated by commas"
          list="tags"
          value={raw}
          onChange={(e) => {
            set(e.target.value)
            edit({ tags: tags(e.target.value) })
          }}
        />
        <datalist id="tags">
          {Array.from(new Set(others.flatMap((m) => m.tags)))
            .filter((t) => !n.tags.includes(t))
            .map((t) => (
              <option key={t} value={[...n.tags, t].join(', ')} />
            ))}
        </datalist>
      </div>
      <div className="toolbar">
        {tools.map(({ Icon, key, run }) => (
          <button
            className={'icon ' + (editor.isActive(key) ? 'selected' : '')}
            title={key.replace(/[A-Z]/g, (x) => ' ' + x.toLowerCase())}
            key={key}
            onClick={run}
          >
            <Icon />
          </button>
        ))}
        <input
          hidden
          type="file"
          ref={file}
          accept="image/png,image/jpeg,image/gif,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f)
              readImage(
                f,
                (src) => {
                  if (!editor.isDestroyed) chain().setImage({ src }).run()
                  fail('')
                },
                (message) =>
                  fail(message || 'Could not read this image. Choose a supported image file.'),
              )
            e.target.value = ''
          }}
        />
      </div>
      {url !== null && (
        <form
          className="flex gap-2 flex-wrap mt-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!url) chain().extendMarkRange('link').unsetLink().run()
            else if (editor.state.selection.empty && !editor.isActive('link'))
              chain()
                .insertContent({
                  type: 'text',
                  text: url,
                  marks: [{ type: 'link', attrs: { href: url } }],
                })
                .run()
            else chain().extendMarkRange('link').setLink({ href: url }).run()
            link(null)
          }}
        >
          <input
            autoFocus
            className="field flex-1"
            type="url"
            pattern="https?://.*"
            value={url}
            placeholder="https://…"
            onChange={(e) => link(e.target.value)}
          />
          <button>{url ? 'Apply' : 'Unlink'}</button>
          <button type="button" onClick={() => link(null)}>
            Cancel
          </button>
        </form>
      )}
      {error && <p>{error}</p>}
      <EditorContent
        editor={editor}
        className={
          a.space.large && !a.space.textSize ? 'text-[length:calc(var(--text-lg)*1.25)]' : 'text-lg'
        }
        style={{
          fontFamily: a.space.serif ? 'var(--display)' : 'inherit',
        }}
      />
      <time>
        Created {new Date(n.created).toLocaleString()} · Edited{' '}
        {new Date(n.updated).toLocaleString()}
      </time>
      <HistoryList
        n={n}
        restore={(v) =>
          a.confirm(
            'Restore this version? Your current text will be kept in history.',
            'Restore',
            () => {
              editor.commands.setContent(v.body, { emitUpdate: false })
              edit({ title: v.title, body: v.body, history: n.history || [] })
              a.notify('Version restored')
            },
          )
        }
      />
      <section>
        <div className="row wrap">
          <h2>Connections</h2>
          <button className="field" onClick={() => a.show({ kind: 'Connect note', id: n.id })}>
            <Plus />
            Connect note
          </button>
        </div>
        {!links.length && <p>You haven’t linked this note to another one yet.</p>}
        {links.map((m) => (
          <div className="row" key={m.id}>
            <button className="choice" onClick={() => a.open(m)}>
              {title(m)}
            </button>
            <button
              title="Remove connection"
              onClick={() => edit({ links: n.links.filter((id) => id !== m.id) })}
            >
              <X />
            </button>
          </div>
        ))}
      </section>
      <section>
        <h2>Notes that link here</h2>
        {!incoming.length && <p>No other notes link here yet.</p>}
        {incoming.map((m) => (
          <button className="choice" key={m.id} onClick={() => a.open(m)}>
            {title(m)}
          </button>
        ))}
      </section>
      {!!related.length && (
        <section>
          <h2>Notes with similar tags</h2>
          {related.map((m) => (
            <button className="choice" key={m.id} onClick={() => a.open(m)}>
              {title(m)}
            </button>
          ))}
        </section>
      )}
    </div>
  )
}
