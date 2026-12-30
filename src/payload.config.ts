import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { PaymentEvents } from './collections/PaymentEvents'
import { RateLimits } from './collections/RateLimits'
import { InvoiceCounters } from './collections/InvoiceCounters'
import { Pages } from './collections/Pages'
import { ConsentRecords } from './collections/ConsentRecords'
import { Testimonials } from './collections/Testimonials'
import { Posts } from './collections/Posts'
import { Enquiries } from './collections/Enquiries'
import { Batches } from './collections/Batches'
import { Courses } from './collections/Courses'
import { Products } from './collections/Products'
import { Handwriting } from './globals/Handwriting'
import { Home } from './globals/Home'
import { Settings } from './globals/Settings'
import { About } from './globals/About'
import { enableRowLevelSecurity } from './lib/db-rls'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Pictures live in a private Supabase Storage bucket. Visitors never reach it: every file goes through
// /api/media/file, where the Media access rule decides. These keys open every bucket: server only.
const { S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Products, Courses, Batches, Media, Orders, PaymentEvents, RateLimits, InvoiceCounters, Pages, ConsentRecords, Testimonials, Posts, Enquiries],
  globals: [Settings, Home, Handwriting, About],
  // Content in English, Tamil and Hindi (docs/05 section 6; docs/06 step 10). Empty Tamil or Hindi
  // falls back to English. Only fields marked `localized: true` have a version per language.
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'ta', label: 'தமிழ்' },
      { code: 'hi', label: 'हिन्दी' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    afterSchemaInit: [enableRowLevelSecurity],
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  // Vercel refuses anything above 4.5 MB, so staff get a clear refusal just below that.
  upload: { limits: { fileSize: 4 * 1024 * 1024 } },
  plugins: [
    s3Storage({
      // Without the keys (CI), files stay in the local media folder.
      enabled: Boolean(S3_ENDPOINT && S3_REGION && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY),
      // Its two hidden columns exist with or without the keys, so every environment has the same tables.
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: 'site-pictures',
      config: {
        endpoint: S3_ENDPOINT,
        region: S3_REGION,
        forcePathStyle: true, // Supabase needs it
        credentials: { accessKeyId: S3_ACCESS_KEY_ID ?? '', secretAccessKey: S3_SECRET_ACCESS_KEY ?? '' },
      },
    }),
  ],
})
