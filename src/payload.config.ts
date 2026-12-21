import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'

import { Admins } from './collections/Admins'
import { Folders } from './collections/Folders'
import { Media } from './collections/Media'
import { Snapshots } from './collections/Snapshots'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const secret = process.env.PAYLOAD_SECRET?.trim()

if (
  !secret ||
  secret.length < 32 ||
  secret === 'replace-with-a-long-random-string' ||
  secret === 'change-me-in-production'
)
  throw new Error('Set PAYLOAD_SECRET to a unique random value of at least 32 characters.')

export default buildConfig({
  secret,
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URI || 'file:./mindspace.db',
    },
  }),
  editor: lexicalEditor(),
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [Admins, Media, Folders, Tags, Users, Snapshots],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
})
