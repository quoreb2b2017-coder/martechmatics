# One service runs everything: the public site, /admin and the API, on one port.
# Railway builds this file automatically from the repository root.
# Local test:  docker build -t martechmatics . && docker run -p 3000:3000 --env-file backend/.env martechmatics
# Mount a volume at /app/media for uploaded and generated images.

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat tzdata su-exec
WORKDIR /app

FROM base AS deps
COPY backend/package.json backend/package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY backend/ .
ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1
# The build reads published content, so these must be set as Railway variables.
ARG DATABASE_URI
ARG PAYLOAD_SECRET
ARG NEXT_PUBLIC_SITE_URL
ENV DATABASE_URI=$DATABASE_URI PAYLOAD_SECRET=$PAYLOAD_SECRET NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN npm run build
RUN mkdir -p media

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Scheduled articles run inside the server.
ENV PAYLOAD_JOBS_AUTORUN=true
# Cron times (STUDIO_CRON) are read in this time zone.
ENV TZ=Asia/Kolkata
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
RUN mkdir .next && chown nextjs:nodejs .next
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Images that ship with the code; the entrypoint copies them into the volume.
COPY --from=builder --chown=nextjs:nodejs /app/media ./media-seed
COPY --chmod=755 backend/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server.js"]
