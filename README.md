# Afishole Water Gardens — Website

A complete, portable website you own outright. No Wix, no platform
lock-in, no build step, no subscriptions. Plain HTML/CSS/JavaScript
hosted **free on Cloudflare Pages**, with a **visual admin at
`/admin`** (Decap CMS) for photos, services, text, prices and
galleries — no coding.

**Status: built for Karra's approval. Nothing here has touched
afishole.com, Wix, or DNS.** Migration happens only after approval,
following the checklist near the bottom.

---

## What it costs: $0

Every service below is used on its free tier, in accounts registered
to Karra. No card required for any of them. If a free tier ever
changes, the site is plain files — it can move to Netlify or any
static host in an afternoon (see "Leaving Cloudflare" at the end).

| Service | Used for | Cost |
|---|---|---|
| Cloudflare Pages | Hosting, SSL, custom domain, unlimited bandwidth | Free |
| Cloudflare Pages Functions | Estimate-form endpoint (`/api/estimate`) | Free tier (100k requests/day) |
| Cloudflare Turnstile | Form spam protection (no annoying CAPTCHAs) | Free |
| Cloudflare Access | Password/email gate in front of `/admin` | Free (up to 50 users) |
| GitHub | Source code + living backup + admin saves | Free |
| Decap CMS | The visual admin itself (open source) | Free |
| Resend | Form notification + visitor confirmation email | Free tier (3,000 emails/mo) |
| Google Fonts | Cormorant Garamond + Manrope typefaces | Free |

The only recurring cost in the whole setup is the domain name
itself (afishole.com registration, currently at Wix) — which you
already pay, and which can later transfer to Cloudflare Registrar
at cost if you want Wix fully out of the picture.

## The files

| File / folder | What it is | Do you edit it? |
|---|---|---|
| `admin/` | Visual admin (Decap CMS) — visit `/admin` on the live site | No — you use it in the browser |
| `assets/content.json` | **All editable content**: business info, headlines, services, prices, gallery, service area | Only through the admin |
| `assets/` (photos & videos) | Every photo and video on the site | Through the admin's media upload |
| `index.html` | Layout, design and animations | No need — leave it alone |
| `functions/api/estimate.js` | Form endpoint: spam checks + email | No — settings live in Cloudflare |
| `functions/api/auth.js`, `functions/api/callback.js` | Admin GitHub login (`/api/auth`, `/api/callback`) | No — keys live in Cloudflare |
| `_redirects`, `_headers`, `wrangler.toml` | Old Wix URL redirects, security/cache headers, Pages config | No |
| `sitemap.xml`, `robots.txt` | Search-engine files (canonical: https://www.afishole.com) | No |
| `netlify.toml`, `vercel.json` | Same redirects for other hosts (portability insurance) | No |
| `README.md` | This guide | — |

Ignore `audits/`, `.harness/`, `.space-build*/` if present — those
are Muse preview artifacts, never uploaded anywhere.

## The visual admin (`/admin`)

What you can do there, without code: upload project photographs,
add/remove/reorder gallery items, edit every service card (photo,
words, price), change headlines and intro text, update maintenance
plans and the rates list, edit phone/email/hours, and manage the
service-area list. Saving publishes automatically — Cloudflare
rebuilds the site in about a minute.

**About the password, honestly:** there is no password stored in
this website's code, because a password inside page code protects
nothing — anyone can read it. Real protection activates at
deployment with two free logins, both in your name:

1. **Cloudflare Access** sits in front of `/admin` — only your
   email address gets past it (one-time code sent to your inbox,
   or your Google login).
2. **GitHub login** authorizes the admin to save changes to your
   repository.

The site is deployed on Cloudflare Pages
(`afishole-water-gardens`, https://afishole-water-gardens.pages.dev)
from the GitHub repo `afishole/afishole-website`, and
`admin/config.yml` is already wired to both. The login endpoints
live on the site itself (`/api/auth` + `/api/callback`, in
`functions/api/`) — no separate OAuth worker. Login activates once
the OAuth App keys below are in place; until then `/admin` loads
but cannot log in. That's expected, not broken.

### One-time admin setup

1. ~~GitHub repo + Cloudflare Pages connect-to-Git~~ — done
   (Dec 15, 2026): repo `afishole/afishole-website`, Pages project
   `afishole-water-gardens`, framework preset **None**, no build
   command, output directory `/`. Every push redeploys the site.
2. Register a free **GitHub OAuth App** (GitHub → Settings →
   Developer settings → OAuth Apps → New OAuth App):
   - Application name: `Afishole Website Admin`
   - Homepage URL: `https://afishole-water-gardens.pages.dev`
   - Authorization callback URL:
     `https://afishole-water-gardens.pages.dev/api/callback`
3. In **Cloudflare Pages → afishole-water-gardens → Settings →
   Environment variables** (Production), add the OAuth App's keys:
   `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` (encrypt the
   secret). Redeploy so the functions pick them up. The secret
   lives only there — never in this code or the repo.
4. **Cloudflare Zero Trust → Access → Applications → Add**: protect
   `afishole-water-gardens.pages.dev/admin*` (and later
   `www.afishole.com/admin*`), policy = allow only your email.
   (Free plan; ignore the paid upsells.)
5. Visit `https://afishole-water-gardens.pages.dev/admin`, log in
   with GitHub, make a small edit, save, and watch it appear on
   the site a minute later.
6. When afishole.com becomes the live domain: update `base_url`
   in `admin/config.yml` and the OAuth App's homepage/callback
   URLs to `https://www.afishole.com` (callback:
   `https://www.afishole.com/api/callback`). Nothing else changes.

Every save is a Git commit, so every version of the site is kept
forever and any edit can be undone from GitHub's history.

### Photo rules that keep it fast and honest

- Finished-work photos only — no construction shots, no stock.
- Landscape photos suit service cards best; gallery takes any shape.
- Compress before upload when you can (free: squoosh.app), aim
  under ~500 KB per photo. The site already serves smaller WebP
  versions of the launch photos to phones automatically.
- Videos: muted MP4, under Cloudflare Pages' **25 MiB per-file
  limit** — ideally under 3 MB. HandBrake (free) preset "Web /
  Gmail Large 3 Minutes 720p30" is a good starting point.

## Video backgrounds

Optimized well under Cloudflare's 25 MiB per-file limit, with a
poster image shown first so the page is never blank:

| File | Size | Used where |
|---|---|---|
| `assets/hero.mp4` (960×540) | 1.4 MB | Hero, larger screens |
| `assets/hero-mobile.mp4` (640×360) | 610 KB | Hero, phones |
| `assets/pond.mp4` (854×480) | 982 KB | Gallery video tile |
| `assets/intro-rebuilt.mp4` (1280×720) | 2.2 MB | Intro before/rebuilt animation |

All muted, inline, looping, no audio track. The hero video does
not load at all for visitors with reduced-motion settings, Data
Saver on, or a 2G connection — they get the poster photograph.
The gallery video loads only when scrolled into view and pauses
off-screen.

**Intro before/rebuilt animation:** the photo above Services
crossfades between the original waterfall (labeled "Before") and
Karra's video of the rebuilt flagstone cascade running (labeled
"Rebuilt", `assets/intro-rebuilt.mp4`, 12-second muted loop,
lazy-loaded when scrolled into view). For reduced-motion / Data
Saver visitors, the poster frame from the same clip
(`assets/intro-rebuilt-poster.webp`) carries the crossfade.

## The estimate form

Layers of spam protection: an invisible honeypot field, a
minimum-fill-time check, server-side validation, and **Cloudflare
Turnstile** (free, usually invisible — no picture puzzles).
Submissions email **afishole@gmail.com** with the visitor's address
as reply-to, the visitor gets a confirmation email, and the page
shows a clear "Request sent" confirmation. If anything in that
chain is unavailable, the form instead presents pre-written
**Send by Email / Send by Text** buttons — a request is never
silently lost.

### One-time form setup (at deployment, ~15 minutes)

1. **Turnstile:** Cloudflare dashboard → Turnstile → Add widget
   for `afishole.com`. Copy the **site key** into the admin
   (Business info → "Turnstile site key"). Copy the **secret key**
   into Pages → Settings → Environment variables as
   `TURNSTILE_SECRET_KEY`.
2. **Email sending (Resend, free):** create a Resend account,
   add domain `afishole.com`, and add the DKIM/SPF DNS records it
   shows you **in addition to** your existing records (never
   replace existing mail records — see migration checklist).
   Create an API key, then in Pages environment variables set:
   - `RESEND_API_KEY` = the key
   - `ESTIMATE_FROM_EMAIL` = `Afishole Website <website@afishole.com>`
   - `ESTIMATE_TO_EMAIL` = `afishole@gmail.com` (optional; default)
3. Redeploy (Pages → Deployments → Retry, or push any commit),
   submit a test request from your phone, and confirm both emails
   arrive and the page shows "Request sent".

Why Resend: Cloudflare Email Routing can *receive* mail for the
domain free, but sending form notifications needs a sending
service. Resend's free tier (3,000/month) is far beyond estimate
volume, needs no card, and the account is yours. Swapping it later
is one environment variable plus a small code change in
`functions/api/estimate.js` (a generic webhook option is already
built in as `ESTIMATE_WEBHOOK_URL`).

## Mobile performance

- Responsive WebP images (480/800/1400px) with JPG fallback;
  phones download the small versions, not desktop files.
- Everything below the hero lazy-loads; gallery video loads on
  scroll into view; hero video is poster-first and skipped on
  slow connections / Data Saver / reduced motion.
- One small content file, no frameworks, no trackers, fonts with
  `display=swap` so text renders immediately.
- Big tap targets, sticky Call / Request-an-Estimate bar on phones.

## Backup — three layers

1. **GitHub is the living backup.** Every admin save and every
   code change is versioned there forever. Restore any earlier
   version from the repository's commit history.
2. **Cloudflare Pages keeps every deployment.** Pages →
   Deployments → any previous version can be rolled back to in
   one click.
3. **Downloadable zip:** in GitHub, **Code → Download ZIP** gives
   a complete copy of the site any time. Do this after big photo
   additions and keep a copy somewhere boring (Google Drive + a
   USB stick). A zip of this exact launch version was also
   prepared alongside the site files
   (`afishole-website-backup-2026-12-15.zip`).

To restore from a zip on a fresh host: unzip, upload the folder
contents to any static host (or a new Pages project), done — there
is no database to restore.

## Migration checklist — afishole.com (only after approval)

**Golden rule: email records are never deleted or "cleaned up."
Only the records that point the *website* change.**

1. **Inventory first.** In Wix (Domains → afishole.com → DNS),
   screenshot and export/copy **every** DNS record. Pay special
   attention to anything email-related:
   - `MX` records (where mail is delivered)
   - `TXT` records: SPF (`v=spf1 …`), DMARC (`_dmarc`), Google /
     Microsoft / Facebook domain-verification strings
   - `CNAME` records: DKIM selectors (e.g. `google._domainkey`,
     `selector1._domainkey`, Resend's DKIM records later)
   - Any other subdomains in use (`mail`, `ftp`, etc.)
2. **Recreate the zone in Cloudflare before switching anything.**
   Add afishole.com to Cloudflare (free plan); it scans existing
   records — then check its list line-by-line against your Wix
   inventory and manually add anything it missed, especially the
   email records above. Mail-related records stay **DNS only**
   (grey cloud), never proxied.
3. **Deploy and test on the `*.pages.dev` address first** — pages,
   admin login, form emails, old-URL redirects
   (`/services`, `/portfolio`, `/contact-8`, Book Online).
4. **Lower TTL** on the website records at Wix to 300s a day ahead
   if Wix allows, so the switch propagates fast and rollback is
   quick.
5. **Switch nameservers** at Wix to the two Cloudflare provides.
   The domain stays registered at Wix; only DNS moves. In
   Cloudflare, point `www` and the apex at the Pages project
   (Pages → Custom domains) — these web records are the *only*
   ones that change.
6. **Verify immediately after propagation:** site loads on
   afishole.com and www, SSL padlock present, send yourself an
   email from an outside account and reply to it, submit a test
   estimate, log into `/admin`.
7. **Keep the Wix site live for at least a week** as rollback.
   Only cancel Wix hosting once everything above is verified.
   (Domain registration can stay at Wix or transfer to Cloudflare
   Registrar later — separate decision, no rush.)
8. **SEO carry-over:** submit `https://www.afishole.com/sitemap.xml`
   in Google Search Console, confirm the Google Business Profile
   website link is `https://www.afishole.com`, and spot-check that
   old Wix URLs land on the right sections (301 redirects are
   already in `_redirects`).

Rollback at any point: switch the nameservers back to Wix's.
Nothing in this process deletes the Wix site or your email.

## Leaving Cloudflare (portability)

The site is plain files with no build step. `netlify.toml` and
`vercel.json` carry the same redirects; the form falls back to
email/text buttons anywhere, and Netlify Forms markup is already
in the form. Decap CMS works with any Git-connected host. You are
never locked in — that's the point of building it this way.

## Longevity notes

- Vanilla HTML/CSS/JS: no framework to go stale, nothing to
  "rebuild every few years." Browsers will render this in a decade.
- All content in one JSON file the admin edits; design in one
  HTML file; form logic in one small function file.
- Expand by adding sections to `index.html` + fields to
  `admin/config.yml` + content to `assets/content.json` — or just
  keep adding gallery photos and services through the admin.
