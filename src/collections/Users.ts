import type { CollectionConfig } from 'payload'
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { hidden: true },
  auth: { tokenExpiration: 604800, maxLoginAttempts: 6 },
  access: {
    admin: () => false,
    create: ({ req }) => req.context.mindspaceSignup === true,
    read: ({ req }) => (req.user?.collection === 'users' ? { id: { equals: req.user.id } } : false),
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'name', type: 'text', maxLength: 80 },
    {
      name: 'googleSubject',
      type: 'text',
      unique: true,
      index: true,
      admin: { hidden: true },
      access: { read: () => false, update: () => false },
    },
  ],
}
