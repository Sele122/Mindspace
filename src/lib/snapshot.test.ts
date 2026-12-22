import { test } from 'node:test'
import assert from 'node:assert/strict'
import { snapshot } from './snapshot.ts'

const emptyWorkspace = {
  notes: [],
  collections: [],
  dark: false,
  name: 'Mindspace',
  large: false,
  serif: false,
  recent: [],
}

test('accepts a valid empty workspace snapshot', () => {
  assert.equal(snapshot.safeParse(emptyWorkspace).success, true)
})

test('accepts supported text sizes and rejects unknown values', () => {
  assert.equal(snapshot.safeParse({ ...emptyWorkspace, textSize: 'small' }).success, true)
  assert.equal(snapshot.safeParse({ ...emptyWorkspace, textSize: 'large' }).success, true)
  assert.equal(snapshot.safeParse({ ...emptyWorkspace, textSize: 'huge' }).success, false)
})

test('rejects duplicate IDs across notes and collections', () => {
  const workspace = {
    ...emptyWorkspace,
    notes: [
      {
        id: 'same-id',
        title: 'A note',
        body: '',
        tags: [],
        collection: '',
        created: 1,
        updated: 1,
        pinned: false,
        archived: false,
        links: [],
      },
    ],
    collections: [
      {
        id: 'same-id',
        name: 'A collection',
        description: '',
        color: '#759375',
        created: 1,
      },
    ],
  }
  assert.equal(snapshot.safeParse(workspace).success, false)
})

test('rejects invalid collection colors and malformed note history', () => {
  const workspace = {
    ...emptyWorkspace,
    collections: [
      {
        id: 'collection-1',
        name: 'Ideas',
        description: '',
        color: 'green',
        created: 1,
      },
    ],
  }
  assert.equal(snapshot.safeParse(workspace).success, false)

  const withMalformedHistory = {
    ...emptyWorkspace,
    notes: [
      {
        id: 'note-1',
        title: 'A note',
        body: '',
        tags: [],
        collection: '',
        created: 1,
        updated: 1,
        pinned: false,
        archived: false,
        links: [],
        history: [{ title: 'Earlier', body: '', updated: -1 }],
      },
    ],
  }
  assert.equal(snapshot.safeParse(withMalformedHistory).success, false)
})
