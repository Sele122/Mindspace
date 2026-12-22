import { z } from 'zod'
const id = z.string().min(1).max(150),
  stamp = z.number().int().nonnegative(),
  sample = z.boolean().optional()
const revision = z.strictObject({ title: z.string(), body: z.string(), updated: stamp })
const note = revision.extend({
  id,
  tags: z.array(z.string()),
  collection: z.string(),
  created: stamp,
  pinned: z.boolean(),
  archived: z.boolean(),
  links: z.array(id),
  sample,
  history: z.array(revision).max(20).optional(),
})
const collection = z.strictObject({
  id,
  name: z.string(),
  description: z.string(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  created: stamp,
  sample,
  icon: z.enum(['Folder', 'Book', 'Leaf', 'Idea', 'Layers', 'Work']).optional(),
})
export const snapshot = z
  .strictObject({
    notes: z.array(note),
    collections: z.array(collection),
    dark: z.boolean(),
    name: z.string(),
    large: z.boolean(),
    serif: z.boolean(),
    recent: z.array(z.string()),
    goal: z.string().optional(),
    theme: z.enum(['Paper', 'Forest', 'Midnight', 'Lavender', 'Sand']).optional(),
    textSize: z.enum(['small', 'standard', 'large']).optional(),
    hidden: z.array(z.string()).optional(),
    trash: z.array(note.extend({ deleted: stamp })).optional(),
  })
  .refine((v) => {
    const ids = [...v.notes, ...v.collections, ...(v.trash ?? [])].map((x) => x.id)
    return new Set(ids).size === ids.length
  })
