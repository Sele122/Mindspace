import NotePicker from './NotePicker'
import { useState, useRef } from 'react'
import { Orbit, ArrowUp, ArrowRight, FileText, Plus } from 'lucide-react'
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
  const [online, enable] = useState(false)
  const [text, type] = useState(''),
    [ids, select] = useState<string[]>([]),
    [messages, add] = useState<(Answer & { prompt: string })[]>([]),
    [loading, wait] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const useAI = online && !!a.cloud.profile?.ai
  const limit = useAI ? 12 : Infinity
  const notes = ids.length ? a.active.filter((n) => ids.includes(n.id)) : a.active.slice(0, limit)
  const tooMany = notes.length > limit
  async function send(prompt: string) {
    if (!prompt.trim() || loading || tooMany) return
    if (prompt === prompts[5]) {
      type('Structure: ')
      input.current?.focus()
      return
    }
    wait(true)
    type('')
    try {
      await new Promise((r) => requestAnimationFrame(r))
      let answer: Answer
      if (useAI) {
        const refs = notes
        const response = await fetch('/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Mindspace': '1' },
          body: JSON.stringify({
            prompt,
            notes: refs.map((n) => ({
              title: title(n).slice(0, 200),
              text: plain(n).slice(0, 2500),
            })),
          }),
        })
        const data = await response.json()
        answer = { text: data.text || data.error, refs: response.ok ? refs : [], draft: data.text }
      } else answer = localAnswer(prompt, notes)

      add((m) => [...m, { prompt, ...answer }])
    } catch {
      const message =
        online && a.cloud.profile?.ai
          ? 'Couldn’t reach the AI. Check your connection or turn off AI to search your notes.'
          : 'Could not read notes. Try another selection.'
      add((m) => [...m, { prompt, text: message, refs: [] }])
    } finally {
      wait(false)
    }
  }
  return (
    <div className="companion">
      <div className="flex items-center gap-3 mb-3">
        <Orbit className="violet" size="2.125rem" />
        <h1>AI Companion</h1>
      </div>
      <p className="text-base">
        Find a passage, explore a theme or turn a thought into an outline.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 mb-6">
        {a.cloud.profile?.ai ? (
          <label className="ai-toggle">
            <input
              type="checkbox"
              role="switch"
              className="sr-only"
              checked={online}
              onChange={(e) => enable(e.target.checked)}
            />
            <span aria-hidden="true" />
            Use AI
          </label>
        ) : a.cloud.profile ? (
          <span className="muted">AI isn’t available right now.</span>
        ) : (
          <button className="violet font-medium" onClick={() => a.go('Settings')}>
            Sign in to use AI <ArrowRight size="0.9375rem" />
          </button>
        )}
        <span className="muted text-sm">
          {useAI
            ? 'Your question and parts of the chosen notes go to Groq for an AI answer.'
            : 'AI is off. Your questions stay on this device.'}
        </span>
      </div>
      <NotePicker a={a} notes={notes} limit={limit} custom={!!ids.length} onSelect={select} />
      {tooMany && (
        <p role="alert" className="mt-3">
          Choose up to 12 notes or turn off AI to use them all.
        </p>
      )}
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
          Reading notes…
        </p>
      )}
      <div className="flex gap-2 flex-wrap my-6">
        {prompts.map((p) => (
          <button disabled={loading || tooMany} key={p} className="field" onClick={() => send(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className="capture flex gap-2 items-end">
        <textarea
          ref={input}
          placeholder="Ask about your notes…"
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
          disabled={loading || tooMany || !text.trim()}
          onClick={() => send(text)}
        >
          <ArrowUp />
        </button>
      </div>
    </div>
  )
}
