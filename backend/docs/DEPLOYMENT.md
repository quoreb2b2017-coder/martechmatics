# Deployment

The app is one Next.js project: the public site and the CMS deploy together. You need four services:

| Need | Suggested low-cost option | Alternatives |
| --- | --- | --- |
| Hosting | Vercel | Railway, Render, Fly.io, any Docker host (see `Dockerfile`) |
| Postgres | Neon | Supabase, Railway Postgres, Amazon RDS |
| Media storage | Cloudflare R2 | Amazon S3, Supabase Storage, any S3-compatible bucket |
| Email | Brevo SMTP relay | Postmark, Amazon SES, Resend SMTP, any SMTP provider |

Local disk is not durable on serverless hosts, so production media must go to a bucket.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URI` | yes | Postgres connection string. Use the pooled connection string on Neon or Supabase. |
| `PAYLOAD_SECRET` | yes | Long random string (`openssl rand -hex 32`). Signs CMS sessions. |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://martechmatics.com` in production. Drives canonical URLs, feeds, sitemaps and robots rules. |
| `NEWSLETTER_TOKEN_SECRET` | yes | Separate random string. Signs newsletter confirmation and unsubscribe links. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | yes for production | Outgoing email. Without them, production refuses newsletter signups rather than losing them. |
| `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` | recommended | Sender for confirmation emails. Use a domain with SPF, DKIM and DMARC set up. |
| `NOTIFY_EMAIL` | recommended | Where contact and advertising form notifications go. |
| `BREVO_API_KEY` | optional | Adds confirmed subscribers to Brevo lists. Set each newsletter's list ID in Site settings. |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | yes for serverless | Media storage. For R2, `S3_REGION=auto` and `S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com`. |
| `S3_PUBLIC_HOST` | optional | Hostname to allow in `next/image` if you serve media straight from the bucket. |
| `CRON_SECRET` | yes on serverless | Bearer token the scheduler uses to run scheduled publishing. |
| `PAYLOAD_JOBS_AUTORUN` | long-running hosts | `true` runs the scheduler inside the server (set by the Dockerfile). |
| `NEXT_PUBLIC_NEWSROOM_TZ`, `NEXT_PUBLIC_NEWSROOM_TZ_LABEL` | optional | Time zone for timestamps. Defaults to `America/New_York` and `ET`. |
| `DB_PUSH` | development only | `true` lets the dev server create tables without migrations. Never set it in production. |

## Database migrations

Production uses migrations, never schema push.

1. Change a collection or field locally.
2. Run `npm run generate:types` and `npm run generate:importmap`.
3. Run `npm run migrate:create describe-the-change` against your local database and review the generated file in `src/migrations`.
4. Commit the migration with the code change.
5. Deploy. The build command `npm run build:ci` applies pending migrations before building.

The initial migration (`src/migrations/*_initial.ts`) creates the whole schema.

## First deployment on Vercel

1. Create the Postgres database, the R2 bucket and the SMTP credentials.
2. Import the repository into Vercel. Set the **Build Command** to `npm run build:ci` and add the environment variables above.
3. Deploy. The first build applies the initial migration. It also reads published content, so the build needs `DATABASE_URI`.
4. Seed the production database once, from your machine, pointed at production:

   ```bash
   DATABASE_URI=<production> NODE_ENV=production SEED_FORCE=true \
   SEED_ADMIN_EMAIL=you@yourdomain.com SEED_ADMIN_PASSWORD='<strong password>' \
   npm run seed
   ```

5. Sign in at `/admin`, then work through [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md).
6. Add the domain in Vercel and set `NEXT_PUBLIC_SITE_URL` to it. Redeploy so canonical URLs and robots rules use it.

`robots.txt` blocks all crawling unless the site URL contains `martechmatics.com` and the deployment is production, so previews and staging never get indexed.

## Scheduled publishing

Editors can schedule articles and comparisons. Something has to run the job queue:

- **Long-running server** (Docker, Railway, Render, a VPS): set `PAYLOAD_JOBS_AUTORUN=true`. The queue runs every minute inside the server.
- **Vercel or other serverless hosts**: call the job endpoint from a cron with the secret.

  On Vercel plans that allow frequent cron jobs, add `vercel.json`:

  ```json
  {
    "crons": [{ "path": "/api/payload-jobs/run?allQueues=true", "schedule": "*/5 * * * *" }]
  }
  ```

  Vercel sends `Authorization: Bearer $CRON_SECRET` automatically when `CRON_SECRET` is set. On plans that limit cron frequency, use any external scheduler (GitHub Actions on a schedule, a hosted cron service) to send:

  ```bash
  curl -H "Authorization: Bearer $CRON_SECRET" "https://martechmatics.com/api/payload-jobs/run?allQueues=true"
  ```

Pieces publish within one cron interval of their scheduled time.

## Docker

```bash
docker build -t martechmatics \
  --build-arg DATABASE_URI=... --build-arg PAYLOAD_SECRET=... --build-arg NEXT_PUBLIC_SITE_URL=https://martechmatics.com .
docker run -p 3000:3000 --env-file .env martechmatics
```

Run `npm run migrate` against the database before the first build.

## Email deliverability

Before sending newsletters:

- Publish SPF, DKIM and DMARC records for the sending domain.
- Send from an address on your own domain, not a free mailbox.
- Keep the double opt-in on. It protects your sender reputation and gives you a consent record for each subscriber.

## Backups

Turn on automated backups or point-in-time recovery for Postgres, and versioning on the media bucket. Test a restore before launch.

## Analytics

Choose a provider in **Site settings → Advertising and analytics**. Analytics loads only after a reader accepts analytics cookies. If you switch to a provider other than Plausible or GA4, add its domains to the content security policy in `next.config.ts`.
