# Deploying MartechMatics

One Railway service runs everything on one URL: the public site, `/admin` and the API.
It is built from the `Dockerfile` in the repository root. Railway finds it automatically.

## 1. MongoDB Atlas

Network Access: allow `0.0.0.0/0`.

## 2. Railway

1. New project, Deploy from GitHub repo, choose this repository.
2. Settings:
   - Root Directory: **leave empty** (the Dockerfile is at the root).
   - Builder: Dockerfile (picked automatically).
   - Healthcheck Path: `/api/health`.
   - Leave Build Command and Start Command empty.
3. Attach a **Volume** with mount path `/app/media`. Images live there. The images in `backend/media` are copied into it on every start, without overwriting anything.
4. Networking: Generate Domain (or add your own domain). Port `3000`.
5. Variables (values from your local `backend/.env`; never commit them):

| Variable | Value |
| --- | --- |
| `DATABASE_URI` | Atlas connection string |
| `PAYLOAD_SECRET` | same as local |
| `NEWSLETTER_TOKEN_SECRET` | same as local |
| `NEXT_PUBLIC_SITE_URL` | the Railway URL or your domain, for example `https://martechmatics.com` |
| `PAYLOAD_PUBLIC_SERVER_URL` | the same URL |
| `ANTHROPIC_API_KEY` | your key |
| `UNSPLASH_ACCESS_KEY` | your key |
| `STUDIO_AUTOPILOT` | `true` |
| `STUDIO_AUTOPUBLISH` | `true` |
| `STUDIO_CRON` | `30 23 * * 3,6` (Wednesday and Saturday, 11:30 pm IST) |
| `STUDIO_DAILY_LIMIT` | `1` (articles per run) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL` | when email is ready |

Do not set `FRONTEND_URL`. It is only for a separate frontend host.
Cloudinary is switched off; leave the `CLOUDINARY_*` variables out.
`PAYLOAD_JOBS_AUTORUN=true` and `TZ=Asia/Kolkata` are already set in the image.

6. Deploy. Check `https://<your-url>/api/health` returns `{"ok":true}`, then open the site and `/admin`.

When you add your own domain, update `NEXT_PUBLIC_SITE_URL` and `PAYLOAD_PUBLIC_SERVER_URL` and redeploy.

## Automatic articles

At 11:30 pm IST every Wednesday and Saturday the server drafts the next topic in the queue. If the queue is empty it searches the web for a topic, writes it, checks it and publishes it. Anything that fails the check waits in Admin, Approvals.

- Change days or time with `STUDIO_CRON` (minute hour day month weekday). Every day at 11:30 pm: `30 23 * * *`.
- Stop publishing without review: `STUDIO_AUTOPUBLISH=false`. Stop everything: `STUDIO_AUTOPILOT=false`.
- Run once by hand: Admin, Generate content, Run automation now.

Local and production share one database, so keep `PAYLOAD_JOBS_AUTORUN=false` in your local `backend/.env`.

## Optional: public site on Vercel

The `frontend` folder can be deployed to Vercel (Root Directory `frontend`, variables `PAYLOAD_API_URL` and `NEXT_PUBLIC_MEDIA_URL` set to the Railway URL, `NEXT_PUBLIC_SITE_URL` set to the Vercel URL). Then set `FRONTEND_URL` on Railway to the Vercel URL. Not needed for the single-service setup above.
