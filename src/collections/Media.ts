import type { CollectionConfig } from 'payload'
import { createFolderField, createTagField } from 'payload'
import { isPayloadAdmin } from './access'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: isPayloadAdmin,
    update: isPayloadAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  upload: true,
}
