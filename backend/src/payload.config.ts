import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { searchPlugin } from '@payloadcms/plugin-search'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig, type Plugin } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Articles } from './collections/Articles'
import { Authors } from './collections/Authors'
import { Categories, Tags } from './collections/Categories'
import { GlossaryTerms } from './collections/Glossary'
import { Media } from './collections/Media'
import { Inquiries, NewsletterIssues, Pages, Subscribers } from './collections/Pages'
import { Comparisons, Products, SoftwareCategories, Vendors } from './collections/Software'
import { ConsentRecords, ContentQueue, SiteEvents } from './collections/Studio'
import { Users } from './collections/Users'
import { Homepage, SiteSettings } from './globals'
import { cloudinaryAdapter } from './lib/cloudinary'
import { searchBeforeSync, searchFields } from './lib/search'
import { consentExport } from './server/consentExport'
import { studioEndpoints } from './server/studio/endpoints'
import { runAutopilot } from './server/studio/generate'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const databaseUri = process.env.DATABASE_URI || 'file:./martechmatics.db'
const useMongo = /^mongodb(\+srv)?:\/\//.test(databaseUri)
const usePostgres = /^postgres(ql)?:\/\//.test(databaseUri)
const useCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET,
)

const plugins: Plugin[] = [
  searchPlugin({
    collections: ['articles', 'glossary-terms', 'vendors', 'products', 'comparisons'],
    defaultPriorities: {
      articles: 30,
      comparisons: 25,
      'glossary-terms': 20,
      products: 15,
      vendors: 10,
    },
    beforeSync: searchBeforeSync,
    searchOverrides: {
      admin: { group: 'Site' },
      access: { read: () => true },
      fields: ({ defaultFields }) => [...defaultFields, ...searchFields],
    },
  }),
]

// Media storage: Cloudinary when its keys are set, otherwise an S3-compatible
// bucket, otherwise local disk.
if (useCloudinary) {
  plugins.push(
    cloudStoragePlugin({
      collections: {
        media: {
          adapter: cloudinaryAdapter,
          disableLocalStorage: true,
          prefix: process.env.CLOUDINARY_FOLDER || 'martechmatics',
        },
      },
    }),
  )
} else if (process.env.S3_BUCKET) {
  plugins.push(
    s3Storage({
      collections: { media: true },
      bucket: process.env.S3_BUCKET,
      config: {
        region: process.env.S3_REGION || 'auto',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: !!process.env.S3_ENDPOINT,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  )
}

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
const allowedOrigins = [
  siteUrl,
  process.env.FRONTEND_URL,
  process.env.PAYLOAD_PUBLIC_SERVER_URL,
]
  .map((origin) => origin?.replace(/\/$/, ''))
  .filter((origin): origin is string => Boolean(origin))
  .filter((origin, index, all) => all.indexOf(origin) === index)

export default buildConfig({
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL || undefined,
  admin: {
    user: Users.slug,
    // No Gravatar lookups: keeps editor email hashes off third-party servers.
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' | MartechMatics CMS', robots: 'noindex, nofollow' },
    components: {
      graphics: { Logo: '/admin/Brand#Logo', Icon: '/admin/Brand#Icon' },
      Nav: '/admin/Nav#Nav',
      actions: ['/admin/LogoutButton#LogoutButton'],
      beforeLogin: ['/admin/Login#BeforeLogin'],
      afterLogin: ['/admin/Login#AfterLogin'],
      views: {
        dashboard: { Component: '/admin/Dashboard#DashboardView' },
        privacy: { Component: '/admin/Privacy#PrivacyView', path: '/privacy' },
        analytics: { Component: '/admin/Analytics#AnalyticsView', path: '/analytics' },
        studio: { Component: '/admin/Studio#StudioView', path: '/studio' },
        approvals: { Component: '/admin/Approvals#ApprovalsView', path: '/approvals' },
      },
    },
    livePreview: {
      collections: ['articles', 'pages', 'glossary-terms', 'vendors', 'products', 'comparisons'],
      url: ({ data }) =>
        data?.path ? `${siteUrl}/preview?path=${encodeURIComponent(String(data.path))}` : siteUrl,
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  collections: [
    Articles,
    Authors,
    Categories,
    Tags,
    GlossaryTerms,
    SoftwareCategories,
    Vendors,
    Products,
    Comparisons,
    Pages,
    NewsletterIssues,
    Media,
    Subscribers,
    Inquiries,
    ContentQueue,
    SiteEvents,
    ConsentRecords,
    Users,
  ],
  endpoints: [...studioEndpoints, consentExport],
  globals: [Homepage, SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: useMongo
    ? mongooseAdapter({ url: databaseUri })
    : usePostgres
      ? postgresAdapter({
          pool: { connectionString: databaseUri },
          migrationDir: path.resolve(dirname, 'migrations'),
          push: process.env.DB_PUSH === 'true',
        })
      : sqliteAdapter({
          client: { url: databaseUri },
          // SQLite is for local previews only; schema is pushed automatically.
          push: true,
        }),
  email: process.env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || 'newsletter@martechmatics.com',
        defaultFromName: process.env.EMAIL_FROM_NAME || 'MartechMatics',
        transportOptions: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        },
      })
    : undefined,
  // Scheduled publishing. On a long-running server the queue runs every
  // minute. On serverless hosts, call /api/payload-jobs/run from a cron with
  // the CRON_SECRET bearer token instead (see docs/DEPLOYMENT.md).
  jobs: {
    access: {
      run: ({ req }) => {
        if (req.user) return true
        const auth = req.headers.get('authorization')
        return !!process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`
      },
    },
    autoRun:
      process.env.PAYLOAD_JOBS_AUTORUN === 'true'
        ? [{ cron: '* * * * *', queue: 'default', limit: 20 }]
        : undefined,
    tasks: [
      {
        slug: 'studio-autopilot',
        retries: 0,
        // Off unless STUDIO_AUTOPILOT=true, because every draft costs API credit.
        // Default: Wednesday and Saturday at 11:30 pm, in the server time zone (TZ).
        schedule:
          process.env.STUDIO_AUTOPILOT === 'true'
            ? [{ cron: process.env.STUDIO_CRON || '30 23 * * 3,6', queue: 'default' }]
            : undefined,
        outputSchema: [
          { name: 'attempted', type: 'number' },
          { name: 'done', type: 'number' },
        ],
        handler: async ({ req }) => ({ output: await runAutopilot(req.payload) }),
      },
    ],
  },
  graphQL: { disable: true },
  telemetry: false,
  cors: allowedOrigins,
  csrf: allowedOrigins,
  sharp,
  plugins,
})
