# Deploying MartechMatics

Two services from this one repository:

| Part | Folder | Host | Domain example |
| --- | --- | --- | --- |
| API, admin, image files, schedules | `backend` | Railway (Dockerfile) | `api.martechmatics.com` |
| Public site | `frontend` | Vercel | `martechmatics.com` |

Deploy the backend first. The frontend build reads content from it.

## 1. MongoDB Atlas

In Atlas, Network Access, allow `0.0.0.0/0`. Railway and Vercel do not have fixed IP addresses.

## 2. Backend on Railway

1. New project, Deploy from GitHub repo, choose this repository.
2. Service Settings:
   - Root Directory: `backend`
   - Railway finds `backend/railway.json` and builds `backend/Dockerfile`.
3. Add a **Volume** to the service with mount path `/app/media`. Uploaded and generated images live there. The images already in `backend/media` are copied into it on every start, without overwriting anything.
4. Networking: Generate Domain (or add `api.yourdomain.com`). Set the target port to `3000`.
5. Variables (copy values from your local `backend/.env`; never commit them):

| Variable | Value |
| --- | --- |
| `DATABASE_URI` | Atlas connection string |
| `PAYLOAD_SECRET` | same as local, or a new `openssl rand -hex 32` (a new one signs everyone out) |
| `NEWSLETTER_TOKEN_SECRET` | same as local |
| `NEXT_PUBLIC_SITE_URL` | the Railway URL, for example `https://api.martechmatics.com` |
| `PAYLOAD_PUBLIC_SERVER_URL` | the same Railway URL |
| `FRONTEND_URL` | the Vercel URL, for example `https://martechmatics.com` |
| `ANTHROPIC_API_KEY` | your key |
| `UNSPLASH_ACCESS_KEY` | your key |
| `STUDIO_AUTOPILOT` | `true` |
| `STUDIO_AUTOPUBLISH` | `true` |
| `STUDIO_CRON` | `0 22 * * 3,6` (Wednesday and Saturday, 10 pm) |
| `STUDIO_DAILY_LIMIT` | `1` (articles per run) |
| `PAYLOAD_JOBS_AUTORUN` | `true` (already set in the image) |
| `TZ` | `Asia/Kolkata` (already set in the image) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL` | when email is ready |

Cloudinary is switched off. Leave the `CLOUDINARY_*` variables out.

`DATABASE_URI`, `PAYLOAD_SECRET` and `NEXT_PUBLIC_SITE_URL` are also used during the build. Railway passes them in automatically.

6. Deploy. Check `https://<railway-url>/api/health` returns `{"ok":true}`, then sign in at `/admin`.

Public pages opened on the Railway URL redirect to `FRONTEND_URL`, and its `robots.txt` blocks indexing, so search engines only see the Vercel site.

## 3. Frontend on Vercel

1. Add New Project, import this repository.
2. Root Directory: `frontend`. Framework: Next.js. Keep the default build and install commands.
3. Keep "Include files outside of the Root Directory in the Build Step" on (the default). The pages live in `backend/src`.
4. Environment Variables:

| Variable | Value |
| --- | --- |
| `PAYLOAD_API_URL` | the Railway URL, no trailing slash |
| `NEXT_PUBLIC_MEDIA_URL` | the same Railway URL |
| `NEXT_PUBLIC_SITE_URL` | the Vercel URL or your domain, for example `https://martechmatics.com` |

5. Deploy. Then add your domain in Vercel, update `NEXT_PUBLIC_SITE_URL` here and `FRONTEND_URL` on Railway, and redeploy both.

`/admin` on the public site redirects to the Railway admin.

## Automatic articles

The Railway server runs the schedule itself. At 10 pm IST every Wednesday and Saturday it drafts the next topic in the queue. If the queue is empty it searches the web for a topic, writes it, checks it and publishes it. Anything that fails the check waits in Admin, Approvals.

- Change the days or time with `STUDIO_CRON` (minute hour day month weekday, in `TZ`). Example for every day at 10 pm: `0 22 * * *`.
- Stop publishing without review: `STUDIO_AUTOPUBLISH=false`. Stop everything: `STUDIO_AUTOPILOT=false`.
- Run it once by hand: Admin, Generate content, Run automation now.

Local and production share one database, so keep `PAYLOAD_JOBS_AUTORUN=false` in your local `backend/.env`. Otherwise both machines would run the schedule.

## Before you push

- `backend/.env` and `frontend/.env` are git-ignored. Check `git status` shows neither.
- `backend/media` is now committed (about 34 MB) so the images reach Railway.
