import type { Access, CollectionConfig } from 'payload'
import { snapshot } from '../lib/snapshot'
const own: Access = ({ req }) =>
  req.user?.collection === 'users' ? { owner: { equals: req.user.id } } : false
const controlled = {
  create: ({ req }: { req: import('payload').PayloadRequest }) =>
    req.context.workspaceWrite === true,
  update: () => false,
}
export const Snapshots: CollectionConfig = {
  slug: 'workspace-snapshots',
  admin: { hidden: true },
  access: {
    read: own,
    update: () => false,
    delete: own,
    create: ({ req }) => req.user?.collection === 'users' && req.context.workspaceWrite === true,
  },
  fields: [
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: controlled,
    },
    { name: 'checkpoint', type: 'text', unique: true, required: true, access: controlled },
    {
      name: 'workspace',
      type: 'json',
      required: true,
      validate: (value) => snapshot.safeParse(value).success || 'Invalid workspace',
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (!req.user || req.user.collection !== 'users' || !data || !req.context.workspaceWrite)
          throw Error('Not authorized')
        // Only one device can advance each checkpoint, even for concurrent saves.
        return { ...data, owner: req.user.id, checkpoint: `${req.user.id}:${req.context.previous}` }
      },
    ],
  },
}
