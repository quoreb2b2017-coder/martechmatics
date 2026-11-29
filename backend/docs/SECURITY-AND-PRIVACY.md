# Security and privacy

## Access control

- Public visitors only ever receive **published** documents. Drafts, versions and staff-only fields (internal notes, created-by, starter-content flags, interview recording flags, case-study permission flags, vendor internal notes) are stripped by field-level access, including from the public REST API at `/api`.
- **Subscribers** are readable by administrators only. **Inquiries** are readable by editors and administrators. Neither can be created through the API; only the site's server actions write them.
- **Users**: only administrators create users or change roles. Everyone else can only see and edit their own account, and cannot change their own role.
- **Site settings**: administrators only. **Homepage curation, pages and taxonomy**: editors and administrators.
- CMS logins lock for 15 minutes after five failed attempts. Sessions last eight hours. Cookies are `SameSite=Lax` and `Secure` in production.
- GraphQL is disabled. CORS and CSRF are restricted to the site URL.
- Preview mode can only be entered by a signed-in CMS user.
- The scheduled-job endpoint requires a CMS session or the `CRON_SECRET` bearer token.

These rules are covered by `tests/int/editorial.int.spec.ts`.

## HTTP headers

Set in `next.config.ts` for every response: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, and `Strict-Transport-Security` in production. The public site also sends a content security policy that limits scripts to this origin and the two supported analytics providers, blocks plugins, restricts form targets to this origin and forbids framing by other sites.

The policy allows inline scripts because Next.js uses them for hydration. For a stricter policy, switch to per-request nonces with a `proxy.ts` file (the Next.js 16 name for middleware); note that nonces make every page dynamically rendered.

## Forms

- Newsletter, contact and advertising forms are Next.js server actions, so there is no separate public endpoint to abuse.
- Each form has a hidden honeypot field and a per-connection rate limit.
- Input is length-limited and validated on the server. Errors explain what to fix.
- The rate limiter is in memory. On serverless hosts each instance counts separately, so add your host's firewall rules (for example, a Vercel Firewall rate limit on `POST` requests, since server actions post to the page the form sits on) or swap `src/lib/rateLimit.ts` for a shared store such as Upstash Redis.

## Rich text and links

Rich text is rendered to React elements, never injected as raw HTML. Links are filtered to `http`, `https`, relative paths and anchors, so `javascript:` URLs cannot render. External links get `rel="noopener"`, and paid links get `rel="sponsored nofollow"`. JSON-LD is serialized with `<` escaped. SVG uploads are blocked because SVG files can contain scripts.

## Newsletter data

- **Double opt-in**: a signup creates a pending record and sends a confirmation link. Nothing else is sent until the person clicks "Confirm subscription" on the site. Confirmation needs a click, not just a page visit, because email security scanners open links automatically.
- Confirmation tokens are random, stored only as an HMAC, and expire after 72 hours. Unsubscribe links are signed per subscriber and can be generated for any send without storing anything.
- Each record keeps the exact consent wording the person saw, the time, the page, and the policy version.
- The optional partner-messages checkbox is never pre-ticked and is off unless an administrator enables it in Site settings.
- The form gives the same response whether or not an address is already subscribed, so it cannot be used to check who reads the site.

**Important:** the privacy policy and the signup wording must describe how subscriber data is actually used. If subscriber data will be used for anything beyond sending the newsletters people chose, such as sharing with partners or other businesses owned by the publisher, the privacy policy and consent wording must say so explicitly, and that use must rely on its own opt-in. Have counsel review before launch.

## Cookies and consent

Only one cookie is set without consent: `mm_consent`, which stores the reader's choice. Analytics and advertising scripts load only after a reader accepts them. "Reject non-essential" is as prominent as "Accept all", and "Cookie settings" in the footer reopens the choice at any time.

## Third-party requests

None until consent. Fonts are self-hosted, share buttons are plain links, the CMS uses built-in avatars instead of Gravatar, and Payload telemetry is off.

## Reporting a vulnerability

Publish a security contact (for example `security@martechmatics.com`) and add a `/.well-known/security.txt` file before launch.
