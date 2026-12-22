import { snapshot } from '@/lib/snapshot'
import DOMPurify from 'dompurify'
export type Collection = {
  icon?: 'Folder' | 'Book' | 'Leaf' | 'Idea' | 'Layers' | 'Work'
  id: string
  name: string
  description: string
  color: string
  created: number
  sample?: boolean
}
export type Note = {
  history?: { title: string; body: string; updated: number }[]
  id: string
  title: string
  body: string
  tags: string[]
  collection: string
  created: number
  updated: number
  pinned: boolean
  archived: boolean
  links: string[]
  sample?: boolean
}
export type TextSize = 'small' | 'standard' | 'large'
export type Space = {
  goal?: string
  theme?: 'Paper' | 'Forest' | 'Midnight' | 'Lavender' | 'Sand'
  textSize?: TextSize
  hidden?: string[]
  trash?: (Note & { deleted: number })[]
  notes: Note[]
  collections: Collection[]
  dark: boolean
  name: string
  serif: boolean
  large: boolean
  recent: string[]
}
export function isTextSize(value: string): value is TextSize {
  return value === 'small' || value === 'standard' || value === 'large'
}
export const colors = ['#759375', '#b48a58', '#9886bf', '#7191ab', '#c07e6b', '#699f99']
export const uid = () => crypto.randomUUID()
export function newNote(title = '', body = '', collection = '', tags: string[] = []): Note {
  return {
    id: uid(),
    title,
    body,
    collection,
    tags,
    created: Date.now(),
    updated: Date.now(),
    pinned: false,
    archived: false,
    links: [],
  }
}
export function html(value: string) {
  const div = document.createElement('div')
  div.textContent = value
  return '<p>' + div.innerHTML.replaceAll('\n', '</p><p>') + '</p>'
}
export function plain(n: Note) {
  const doc = document.createElement('template')
  doc.innerHTML = n.body.replace(/<\/(p|li|h\d|pre)>/gi, ' ')
  return doc.content.textContent?.trim() || ''
}
export const title = (n: Note) => n.title.trim() || plain(n).slice(0, 48) || 'Untitled note'
export const tags = (v: string) =>
  Array.from(
    new Set(
      v
        .split(/[,#]/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  )
export function ago(t: number) {
  const m = Math.floor((Date.now() - t) / 60000)
  return m < 1
    ? 'Just now'
    : m < 60
      ? `${m}m ago`
      : m < 1440
        ? `${Math.floor(m / 60)}h ago`
        : m < 2880
          ? 'Yesterday'
          : new Date(t).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              ...(new Date(t).getFullYear() !== new Date().getFullYear()
                ? { year: 'numeric' }
                : {}),
            })
}
export function sample(): Space {
  const collections = ['Personal', 'Projects', 'Reading', 'Ideas', 'Research'].map((name, i) => ({
    name,
    id: `c${i}`,
    color: colors[i],
    description: [
      'Journal entries, reflections and routines.',
      'Work in progress and plans for what’s next.',
      'Highlights and lessons from my bookshelf.',
      'Early thoughts and creative experiments.',
      'Questions, observations and field notes.',
    ][i],
    created: Date.now(),
    sample: true,
  }))
  const notes: Note[] = []
  function add(
    name: string,
    body: string,
    c: number,
    t: string,
    mins: number,
    links: number[],
    pinned = false,
  ) {
    const updated = Date.now() - mins * 60000
    notes.push({
      ...newNote(name, html(body), `c${c}`, tags(t)),
      updated,
      created: updated - 3600000,
      id: `n${notes.length}`,
      links: links.map((i) => 'n' + i),
      pinned,
      sample: true,
    })
  }
  add(
    'Weekly reflections',
    'A little space to pause, look back, and set intentions for the week ahead.\n\nWhat felt good?\nSlow mornings before reaching for my phone. I wrote three pages most days.\n\nNext week\nKeep the first hour free for the work that matters.',
    0,
    'reflection,habits',
    120,
    [3, 6],
    true,
  )
  add(
    'The creative process',
    'Creativity is less about waiting for inspiration and more about showing up consistently.\n\nCollect fragments without judgment. Look for patterns later. A daily practice gives unlikely connections a chance to surface.',
    3,
    'creativity,habits',
    300,
    [4, 7],
    true,
  )
  add(
    'Books to revisit',
    'A growing list of books worth returning to, and the ideas that stayed with me.\n\nThe Creative Act — Rick Rubin\nDeep Work — Cal Newport\nThe Poetics of Space — Gaston Bachelard',
    2,
    'books,creativity',
    1500,
    [5],
    true,
  )
  add(
    'Morning pages',
    'Write three pages of whatever is on your mind before the day begins. No editing, no audience. Just make space for the next thought.',
    0,
    'writing,habits',
    12,
    [1],
  )
  add(
    'Designing for calm',
    'How can digital spaces feel less demanding? Start with fewer decisions, predictable rhythms and a little more room between things.',
    1,
    'design,attention',
    46,
    [8],
  )
  add(
    'Deep Work — Cal Newport',
    'The ability to focus without distraction is a skill we can train. Schedule deep work blocks and give them a clear stopping point.',
    2,
    'attention,books',
    180,
    [6],
  )
  add(
    'An experiment in focus',
    'Try two weeks of phone-free mornings. Track how long it takes to settle into writing each day.',
    4,
    'attention,habits',
    380,
    [],
  )
  add(
    'A garden of ideas',
    'What if notes grew like a garden? Plant seeds, revisit often, and prune what no longer serves you.',
    3,
    'writing,creativity',
    2140,
    [2],
  )
  add(
    'Studio redesign',
    'Bring natural materials and indirect light into the workspace. Sketch a quiet reading nook by the window.',
    1,
    'design',
    4200,
    [],
  )
  return {
    notes,
    collections,
    name: 'Alex Morgan',
    dark: false,
    large: false,
    serif: false,
    recent: [],
  }
}
export function clean(space: Space): Space {
  const { notes, collections } = space
  return {
    ...space,
    notes: notes.map((n) => ({
      ...n,
      collection: collections.some((c) => c.id === n.collection) ? n.collection : '',
      links: n.links.filter((id) => id !== n.id && notes.some((x) => x.id === id)),
    })),
  }
}
export function parseBackup(text: string): Space {
  const s = snapshot.parse(JSON.parse(text))
  for (const n of [...s.notes, ...(s.trash ?? [])])
    for (const v of [n, ...(n.history ?? [])])
      v.body = DOMPurify.sanitize(v.body, { USE_PROFILES: { html: true } })
  return clean(s)
}
