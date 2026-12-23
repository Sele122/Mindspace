import NotePicker from './NotePicker'
import { useState, useRef } from 'react'
import { Orbit, ArrowUp, FileText, Plus } from 'lucide-react'
import type { Actions } from './App'
import { type Note, title, plain, newNote, html } from './data'
const prompts = [
  'Summarise notes',
  'Find key ideas',
  'Find related notes',
  'Common themes',
  'Suggest connections',
  'Structure a thought',
]
type Answer = { text: string; refs: Note[]; draft?: string }
function localAnswer(prompt: string, scope: Note[]): Answer {
  const q = prompt.toLowerCase()
  const none = {
    text: 'No matching passages found. Try a title, tag or keyword from your notes.',
    refs: [],
  }
  if (q.startsWith('structure')) {
    const parts = prompt
      .slice(prompt.indexOf(':') + 1)
      .trim()
      .split(/[.\n;]+/)
      .filter((v) => v.trim())
    if (!prompt.includes(':') || !parts.length)
      return { text: 'Write “Structure: ” followed by your rough thoughts.', refs: [] }
    const draft = parts.map((x) => x.trim()).join('\n• ')
    return { text: 'Outline\n• ' + draft, draft: '• ' + draft, refs: [] }
  }
  if (!scope.length) return none
  if (/theme/.test(q)) {
    const counts = [...new Set(scope.flatMap((n) => n.tags))]
      .map((t) => ({ t, count: scope.filter((n) => n.tags.includes(t)).length }))
      .filter((x) => x.count > 1)
      .sort((a, b) => b.count - a.count)
    return counts.length
      ? {
          text: 'Recurring tags\n' + counts.map((x) => `${x.t} — ${x.count} notes`).join('\n'),
          refs: scope.filter((n) => counts.some((x) => n.tags.includes(x.t))),
        }
      : { text: 'No repeated tags in this selection.', refs: [] }
  }
  if (/related|connection/.test(q)) {
    for (const n of scope) {
      const refs = scope.filter(
        (m) =>
          m !== n &&
          !m.links.includes(n.id) &&
          !n.links.includes(m.id) &&
          n.tags.some((t) => m.tags.includes(t)),
      )
      if (refs.length)
        return {
          text:
            `“${title(n)}” shares tags with:\n` +
            refs
              .map((m) => `${title(m)} — ${m.tags.filter((t) => n.tags.includes(t)).join(', ')}`)
              .join('\n'),
          refs: [n, ...refs],
        }
    }
    return { text: 'No new matches yet. Try choosing more notes with similar tags.', refs: [] }
  }
  const summary = /summari|key ideas|extract/.test(q)
  const words =
    q
      .match(/[\p{L}\d]+/gu)
      ?.filter(
        (w) =>
          w.length > 2 &&
          ![
            'the',
            'what',
            'how',
            'where',
            'about',
            'notes',
            'did',
            'are',
            'can',
            'does',
            'from',
            'and',
            'have',
            'with',
            'that',
            'for',
            'tell',
            'saved',
          ].includes(w),
      ) || []
  const score = (s: string) => words.filter((w) => s.toLowerCase().includes(w)).length
  const refs = scope
    .filter((n) => summary || score(title(n) + ' ' + plain(n) + ' ' + n.tags.join(' ')))
    .slice(0, 8)
  if (!refs.length) return none
  return {
    text:
      (summary ? 'From the start of each note' : 'Matching passages') +
      '\n\n' +
      refs
        .map((n) => {
          const sentences = plain(n).split(/(?<=[.!?])\s+/)
          if (!summary) sentences.sort((a, b) => score(b) - score(a))
          return title(n) + '\n' + (sentences[0]?.slice(0, 260) || 'No text')
        })
        .join('\n\n'),
    refs,
  }
}
export default function Companion({ a }: { a: Actions }) {
  const [text, type] = useState(''),
    [ids, select] = useState<string[]>([]),
    [messages, add] = useState<(Answer & { prompt: string })[]>([]),
    [loading, wait] = useState(false),
    [mode, setMode] = useState<'local' | 'ai'>('local'),
    [error, setError] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const notes = ids.length ? a.active.filter((n) => ids.includes(n.id)) : a.active
  function changeMode(next: 'local' | 'ai') {
    if (next === 'ai' && ids.length > 12) select(ids.slice(0, 12))
    setMode(next)
    setError('')
  }
  async function send(prompt: string) {
    if (!prompt.trim() || loading) return
    if (prompt === prompts[5]) {
      type('Structure: ')
      input.current?.focus()
      return
    }
    if (mode === 'ai' && !notes.length) {
      setError('Add or select a note before asking AI.')
      return
    }
    wait(true)
    type('')
    setError('')
    try {
      let answer: Answer
      if (mode === 'ai') {
        const scope = notes.slice(0, 12)
        let remaining = 32_000
        const context = scope.map((n) => {
          const noteTitle = title(n).slice(0, Math.min(200, remaining))
          remaining -= noteTitle.length
          const noteText = plain(n).slice(0, Math.min(6000, remaining))
          remaining -= noteText.length
          return {
            title: noteTitle,
            text: noteText,
            tags: n.tags.slice(0, 20).map((tag) => tag.slice(0, 80)),
          }
        })
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            notes: context,
          }),
        })
        let result: unknown
        try {
          result = await response.json()
        } catch {
          throw new Error('The server returned an invalid response. Please try again.')
        }
        if (!response.ok) {
          const message =
            typeof result === 'object' &&
            result !== null &&
            'error' in result &&
            typeof result.error === 'string'
              ? result.error
              : 'The AI request failed. Please try again.'
          throw new Error(message)
        }
        if (
          typeof result !== 'object' ||
          result === null ||
          !('text' in result) ||
          typeof result.text !== 'string' ||
          !result.text.trim()
        )
          throw new Error('The AI service returned an invalid answer. Please try again.')
        answer = { text: result.text, refs: scope }
      } else {
        await new Promise((r) => requestAnimationFrame(r))
        answer = localAnswer(prompt, notes)
      }
      add((m) => [...m, { prompt, ...answer }])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request failed. Please try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="companion">
      <div className="flex items-center gap-3 mb-3">
        <Orbit className="violet" size="2.125rem" />
        <h1>Companion</h1>
      </div>
      <p className="text-base">
        Find a passage, explore a theme or turn a thought into an outline.
      </p>
      <p className="muted mt-4 mb-6 text-sm">
        {mode === 'local'
          ? 'Local mode keeps your notes on this device.'
          : 'AI mode sends your prompt and up to 12 of these notes to Groq.'}
      </p>
      <div className="mb-5 flex gap-2" role="group" aria-label="Companion mode">
        <button
          className={`field ${mode === 'local' ? 'selected' : ''}`}
          aria-pressed={mode === 'local'}
          onClick={() => changeMode('local')}
        >
          Local
        </button>
        <button
          className={`field ${mode === 'ai' ? 'selected' : ''}`}
          aria-pressed={mode === 'ai'}
          onClick={() => changeMode('ai')}
        >
          AI
        </button>
      </div>
      <NotePicker
        a={a}
        notes={notes}
        limit={mode === 'ai' ? 12 : Infinity}
        custom={!!ids.length}
        onSelect={select}
      />
      {messages.map((m, i) => (
        <div className="my-7" key={i}>
          <div className="bubble">{m.prompt}</div>
          <div className="whitespace-pre-line leading-relaxed">{m.text}</div>
          <div className="flex flex-wrap gap-2 mt-4">
            {m.refs.map((n) => (
              <button className="field" key={n.id} onClick={() => a.open(n)}>
                <FileText />
                {title(n)}
              </button>
            ))}
            {m.draft && (
              <button
                className="primary"
                onClick={() => a.create(newNote('Outline', html(m.draft!)), true)}
              >
                <Plus />
                Save as note
              </button>
            )}
          </div>
        </div>
      ))}
      {loading && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Orbit className="violet motion-safe:animate-[spin_2s_linear_infinite]" />
          {mode === 'ai' ? 'Thinking…' : 'Reading notes…'}
        </p>
      )}
      {error && (
        <p className="danger mt-4" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2 flex-wrap my-6">
        {prompts.map((p) => (
          <button disabled={loading} key={p} className="field" onClick={() => send(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className="capture flex gap-2 items-end">
        <textarea
          ref={input}
          placeholder="Ask about your notes…"
          aria-label="Ask about your notes"
          maxLength={1200}
          value={text}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(text)
            }
          }}
        />
        <button
          className="primary send"
          title="Ask"
          disabled={loading || !text.trim()}
          onClick={() => send(text)}
        >
          <ArrowUp />
        </button>
      </div>
    </div>
  )
}
