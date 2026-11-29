# MartechMatics.com

A B2B marketing technology publication built on **Next.js 16** (App Router) and **Payload CMS 3**, with Postgres in production.

The CMS runs inside the same Next.js app at `/admin`. Editors write, review and publish there; readers see the public site at `/`.

## What is in the box

- **Public site**: homepage with curated slots and a stack-map topic explorer, ten topic hubs, six navigation sections, a news desk with filters, a resource center, a glossary, software intelligence (buying guides, comparisons, product and vendor profiles), author pages, search, newsletters, company and policy pages, and a custom 404.
- **Article templates** for 17 formats in six families (news, analysis, opinion, resources, research, software), each with its own layout rules: table of contents, key points, interview and case-study panels, research methodology, disclosures, corrections, sources, related coverage and author cards.
- **Editorial workflow**: draft, editorial review, fact-check, legal review, approved, scheduled, published, updated, archived, with five roles and enforced rules (for example, news and analysis cannot publish without a named reviewer, and news cannot publish without a source).
- **Trust features**: automatic sponsored, affiliate, opinion and AI-assistance disclosures; permanent correction notes; substantive-update dates separate from typo fixes; verified-credentials gating on author profiles; sourced and dated vendor facts.
- **SEO**: per-page metadata and canonical URLs, NewsArticle and related JSON-LD, breadcrumbs, a full sitemap, a Google News sitemap, RSS, and robots rules that block indexing on non-production hosts. Empty topic hubs return 404 and stay out of the sitemap.
- **Audience**: double opt-in newsletter with stored consent wording, signed unsubscribe links, optional Brevo sync, and contact, correction, removal and advertising forms that land in the CMS.
- **Privacy and security**: consent-gated analytics and ads, security headers and CSP, rate-limited forms with honeypots, hashed tokens, field-level access control, no third-party scripts until consent.
- **Starter content**: ten original guides and explainers, twelve glossary terms and fourteen policy pages, all flagged in the CMS for editorial sign-off before launch.

## Quick start (local)

Requirements: Node 22.12 or later, and Docker or a local Postgres.

```bash
cp .env.example .env            # then fill in PAYLOAD_SECRET and NEWSLETTER_TOKEN_SECRET
docker compose up -d            # local Postgres on port 5432
# in .env: DATABASE_URI=postgres://martechmatics:martechmatics@localhost:5432/martechmatics
#          DB_PUSH=true         (lets the dev server create tables without migrations)
npm install
npm run seed                    # taxonomy, desks, pages, glossary, starter articles
npm run dev                     # http://localhost:3000 and http://localhost:3000/admin
```

The seed prints an admin login. Change the password after you sign in.

No Docker? Set `DATABASE_URI=file:./martechmatics.db` to preview with SQLite. Use Postgres for anything you deploy.

Without SMTP settings, emails are not sent; in development the newsletter confirmation link is printed in the server log so you can test the flow.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with the CMS |
| `npm run build` / `npm start` | Production build and server |
| `npm run build:ci` | Apply migrations, then build (use this in CI and on Vercel) |
| `npm run migrate` / `npm run migrate:create <name>` | Apply or create Postgres migrations |
| `npm run seed` | Create missing starter data (safe to re-run) |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests, plus integration tests against `DATABASE_URI` |
| `npm run test:e2e` | Browser smoke tests against a running site |
| `npm run generate:types` / `generate:importmap` | Regenerate Payload types and the admin import map after schema changes |

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, content model, URLs, taxonomy, rendering and caching
- [docs/EDITORIAL-OPERATIONS.md](docs/EDITORIAL-OPERATIONS.md): roles, workflow, corrections, removals, sponsored and affiliate content, AI use
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): hosting, environment variables, migrations, media storage, email, scheduled publishing
- [docs/SECURITY-AND-PRIVACY.md](docs/SECURITY-AND-PRIVACY.md): headers, access control, forms, consent, data handling
- [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md): everything that must be true before the site goes live
