Copyright (C) 2026 Tranquilo (tranquilo.art)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

# Tranquilo

[![Tests](https://github.com/tranquilo-art/tranquilo-app/actions/workflows/test.yml/badge.svg)](https://github.com/tranquilo-art/tranquilo-app/actions/workflows/test.yml)
[![Vitest coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/tranquilo-art/tranquilo-app/main/badges/coverage.json)](https://github.com/tranquilo-art/tranquilo-app/actions/workflows/test.yml)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](LICENSE)

A calm, ad-free digital museum and open-source art platform.

**Live:** [tranquilo.art](https://tranquilo.art)

## What it does

- **A scrolling feed** of public-domain artwork pulled from five open-access museum and archive APIs, with category and facet filtering (region, era, medium, color).
- **Search** with typo correction and a small concept map.
- **Discover**, a shelf-based browsing layer for hand-curated and rule-based collections that cut across categories.
- **Storylines**, short guided sequences connecting works by shared artist, subject, or documented history.
- **Plot Twist** and **Sets**, two lightweight editorial layers that surface a work's verified backstory where one exists
- **Share links** with rich previews (title, artist, generated preview image)
- **Collect** (bookmark) and export your collection as CSV — free, local-only, no account needed.
- **Ambient music**, crossfading by category, built from CC0/public-domain recordings.

## Tech stack

- **Frontend:** TypeScript, [Vite](https://vitejs.dev), one custom element per component, built with [Bun](https://bun.sh).
- **API:** Vercel serverless functions (TypeScript).
- **Database:** Postgres via [Neon](https://neon.tech) — raw SQL through `@neondatabase/serverless`; [Prisma](https://www.prisma.io) is migrations-only, never a query layer.
- **Testing:** [Vitest](https://vitest.dev) + [Playwright](https://playwright.dev) for TypeScript.

## Getting started

Requires [Bun](https://bun.sh).

```
bun install
bun run dev      # frontend only, hot-reload (Vite) — no /api/** routes
bun run vercel   # frontend + real /api/** functions, needs `vercel link` once and a DATABASE_URL
```

`bun run dev` alone won't show any artwork — the feed fetches its catalogue from `/api/items`, so `bun run vercel` (or a real deploy) is what actually serves it locally. See [`.env.example`](.env.example) for every environment variable the project uses.

`bun run build` produces the static `dist/` that Vercel deploys.

## Testing

```
bun run test           # Vitest — feed ordering, search matching, schema validation
bun run test:coverage  # same, with a coverage report (coverage/)
bun run test:e2e       # Playwright, against a real build
```

Both suites run in CI on every push and pull request against `main` ([`.github/workflows/test.yml`](.github/workflows/test.yml)). The coverage badge above reflects the Vitest suite only — the DOM-bound custom elements under `src/components/` and `src/pages/` are exercised by the ~277-test Playwright suite instead, which this number doesn't include.

## Project layout

- `index.html` — the landing page and scrolling feed.
- `pages/` — the drill-in pages: about, submit-a-collection, Tranquilo Curator (waitlist), privacy, terms, and others.
- `src/` — browser-side TypeScript: components, page entry modules, feed logic, analytics, and shared utilities.
- `api/` — Vercel serverless functions.
- `lib/` — shared server-side TypeScript imported by `api/`.
- `css/` — design tokens and per-component styles.
- `sql/` — the authoritative, hand-run migration history (see [`sql/README.md`](sql/README.md)); `prisma/` mirrors it for tooling but is migrations-only.
- `tests/` — Vitest and Playwright suites.

Full reference: [STANDARDS.md](STANDARDS.md) (stack and tooling) and [CONVENTIONS.md](CONVENTIONS.md) (naming rules).

## Licensing

**Code:** [AGPL-3.0-or-later](LICENSE).

| Source | Basis |
|---|---|
| The Metropolitan Museum of Art | `isPublicDomain` field, from the Met's own Collection API |
| Cleveland Museum of Art | CC0, filtered server-side via the Open Access API |
| Smithsonian Open Access | per-image `usage.access` field (checked at the image level, not the coarser object level) |
| Europeana | each item's own `rights` URI, checked against an open-license allowlist |
| Wikimedia Commons | each file's own license template, checked against the same allowlist |
| National Gallery of Art (Washington) | per-image `openaccess` flag from the NGA Open Data release (CC0) |
| National Palace Museum (Taiwan) | each record's own license statement, which must be Taiwan's [Open Government Data License v1.0](https://data.gov.tw/license) (CC BY 4.0–compatible, attribution required) |
| Te Papa Tongarewa | each image's own rights statement, which must be "No Known Copyright Restrictions"; culturally restricted collections are excluded regardless |
| Wellcome Collection | each image's own license, checked against the same allowlist |
| Art Institute of Chicago | each record's `is_public_domain` field (CC0 data); curatorial descriptions are CC BY 4.0 and credited to the museum |
| Walters Art Museum | the museum's CC0 release of its images and data, which excepts loans and works that may be in copyright: those are left out (loans by credit line; makers with a recorded year from 1956 on; works dated after 1930). Images are the museum's own donation to Wikimedia Commons |
| Brazilian museums via Tainacan (Museu de Arte do Rio Grande do Sul, Museu do Ouro, Museu Regional Casa dos Ottoni) | the museum's own public-domain statement, plus an independent check that the artist is outside Brazil's life + 70 copyright term |

That allowlist accepts CC0, Public Domain Mark, and CC BY of any version, and explicitly rejects CC BY-SA, CC BY-NC, and CC BY-ND — regardless of how open a source's own catalogue-level label claims to be.

**Reference data** (artist-name reconciliation, caption grounding): Wikidata facts (CC0, no attribution required) and the Getty Union List of Artist Names ([ODC-BY 1.0](https://www.getty.edu/research/tools/vocabularies/lod/index.html), attribution required — see [NOTICE](NOTICE)).

**Ambient music:** each track is sourced under its own explicit CC0/Public Domain Mark statement.

## Status

Tranquilo is an early-stage project — there are no user accounts or cross-device sync, and the free "collect" feature is local-storage only by design.

## Contributing

Bug fixes, accessibility improvements, and documentation updates are welcome directly via pull request. For anything larger — a new feature or a structural change — please open an issue first. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations.

### Contributors

Thanks to everyone who has helped with code, design, documentation and ideas ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/loveycakes"><img src="https://avatars.githubusercontent.com/u/309486746?v=4?s=64" width="64px;" alt="Mel"/><br /><sub><b>Mel</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=loveycakes" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://boon.gl/"><img src="https://avatars.githubusercontent.com/u/80543?v=4?s=64" width="64px;" alt="Robert Fletcher"/><br /><sub><b>Robert Fletcher</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=mockdeep" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/elaous"><img src="https://avatars.githubusercontent.com/u/118211557?v=4?s=64" width="64px;" alt="Sam Aouar"/><br /><sub><b>Sam Aouar</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=elaous" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/pollychen-lab"><img src="https://avatars.githubusercontent.com/u/265131177?v=4?s=64" width="64px;" alt="Polly Labs"/><br /><sub><b>Polly Labs</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=pollychen-lab" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/bfs2021"><img src="https://avatars.githubusercontent.com/u/101915083?v=4?s=64" width="64px;" alt="zgy"/><br /><sub><b>zgy</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=bfs2021" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Vamsi-2581"><img src="https://avatars.githubusercontent.com/u/245859299?v=4?s=64" width="64px;" alt="Vamsi-2581"/><br /><sub><b>Vamsi-2581</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=Vamsi-2581" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/bh-official"><img src="https://avatars.githubusercontent.com/u/162908389?v=4?s=64" width="64px;" alt="bh-official"/><br /><sub><b>bh-official</b></sub></a><br /><a href="https://github.com/tranquilo-art/tranquilo-app/commits?author=bh-official" title="Code">💻</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

Found a security issue? Please see [SECURITY.md](SECURITY.md) rather than opening a public issue.

## Documentation

| Doc | What's in it |
|---|---|
| [STANDARDS.md](STANDARDS.md) | The stack, hard constraints, and every rule that exists because something broke without it |
| [CONVENTIONS.md](CONVENTIONS.md) | File naming and code organization |
| [SECURITY.md](SECURITY.md) | What this project handles, and how to report a vulnerability |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to propose and submit changes |
| [AGENTS.md](AGENTS.md) | Conventions for AI coding agents working in this repo |

## Provisioning infrastructure

`PROVISIONING_STRATEGY` selects where the API runs. It is read at build time.

| Value | Behaviour |
| --- | --- |
| `manual` (default, also when unset) | The API is the Vercel functions under `api/`. The frontend calls them with a plain `fetch`, and the Vite build MUST NOT need the `@cloudgear/*` packages (only the typecheck does). |
| `cloudgear` | The API runs on AWS behind the CloudFront router that `setup.ts` declares. The frontend calls it through the cloudgear client, so the build needs the `@cloudgear/*` packages. |

Any other value fails the build. Set it in the Vercel project's environment variables when switching.

0. Prerequisites: Bun 1.x, AWS CLI v2, jq
```
bun --version && aws --version && jq --version
```

1. Install cloudgear (not published to a registry yet)
```
git clone https://github.com/elaous/cloudgear.git ~/cloudgear
cd ~/cloudgear
bun install
bun run link          # links the cloudgear CLI and the @cloudgear/* packages
```

if you cloned it before: git pull origin main && bun install

2. Link cloudgear into the app, from the app's directory
```
cd <path to tranquilo-app>
bun run cloudgear:init              # links the TypeScript packages
cloudgear --help                     # the CLI is the Go binary from the cloudgear releases
```

The `cloudgear:*` scripts in `package.json` run `bunx --no-install cloudgear`, so they MUST
use this linked binary and never fetch a package of that name from the npm registry.
They fail if the link is missing; repeat this step instead of removing `--no-install`.

3. Configure your deployment and sign in to AWS (SSO)
```
cp .env.cloudgear.example .env.cloudgear      # git-ignored
# set ENV_DOMAIN, ENV_ZONE (your DNS names), ENV_SSM_PATH, AWS_ACCOUNT_ID, AWS_PROFILE and AWS_REGION
aws sso login --profile <your-sso-profile>
```

`setup.ts` builds `web.<ENV_DOMAIN>`, `api.<ENV_DOMAIN>` and `cdn.prod.<ENV_DOMAIN>` from these
variables, so a clone deploys to its own domain and AWS account. Every `cloudgear:*` script
loads `.env.cloudgear` and refuses to run when the profile is not the account in `AWS_ACCOUNT_ID`.
`AWS_REGION` MUST be `us-east-1` while CloudFront and ACM certificates are in use.

3b. Create the S3 bucket that holds the cloudgear state (once per account)
```
bun run cloudgear:state:bootstrap
```

It creates `cloudgear-state-<AWS_ACCOUNT_ID>` (override with `CLOUDGEAR_STATE_BUCKET`) with versioning,
default encryption and Block Public Access, and every script then passes
`CLOUDGEAR_STATE=s3://<bucket>/tranquilo-app/` to cloudgear. If you have a local `.cloudgear/state.json`,
upload it once with `bun run cloudgear:state push`.

4. Gandi token for the DNS records (not stored anywhere by cloudgear)
```
read -rs GANDI_TOKEN && export GANDI_TOKEN
```

5. Store the app's secrets in SSM under `ENV_SSM_PATH`
```
bun run cloudgear:env -- .env.prod
bun --env-file=.env.cloudgear scripts/cloudgear.mts secrets list   # every declared name should be "ok"
```

the env file MUST be git-ignored; cloudgear refuses a tracked one

6. Generate the config from `setup.ts`
```
bun run build                       # generate reads dist/index.html
bun run cloudgear:generate -- --project tranquilo-app
# The generated cloudgear.prototxt and cloudgear.env.json are not committed yet: the cloudgear Go analyzer
# cannot read every handler in api/. Keep them local until it can.
```

7. Import what already exists (distributions, certificates, buckets).
```
cp .cloudgear/state.json .cloudgear/state.json.bak 2>/dev/null
bun run cloudgear:import
```

skip it if `.cloudgear/state.json` already has them.

8. Review: read-only, no AWS calls
```
bun run cloudgear:plan
# expected: new Lambdas and schedules (+), a CloudFront distribution for api.<ENV_DOMAIN> (+), everything else no change
bun --env-file=.env.cloudgear scripts/cloudgear.mts check-dns   # optional; apply runs it anyway
```

9. Dry run: apply WITHOUT --auto-approve prints the plan, runs the checks,
```
bun run cloudgear:apply -- --env prod
```

then asks "Do you want to apply?". Answer n to cancel.

10. Apply for real, once the plan is what you expect
```
bun run cloudgear:apply -- --env prod --auto-approve
```

optional: `CG_DEBUG=true bun run cloudgear:apply -- --env prod --auto-approve` (logs every call)

11. Check the result
```
bun run cloudgear:plan             # should now show no changes
cat .cloudgear/endpoints.json      # deployed URLs
curl -i "https://api.<ENV_DOMAIN>/sitemap.xml"   # 403: the router needs the site CDN origin secret
curl -i "https://web.<ENV_DOMAIN>/sitemap.xml"   # the same route through the site CDN
```

check a POST route too: it goes through the site CDN to the API CDN, so the caller MUST send `x-amz-content-sha256` (the SHA-256 hex digest of the body). The frontend gets it from `cdnClient()` in `@cloudgear/cdn/client` (see `src/lib/callApi.ts`); the webhook routes are the exception (see the notes)

**Notes:**

* Routing: the API is served by a CloudFront distribution on `api.<ENV_DOMAIN>` that calls the Lambda function URLs directly, with one route per path (see `setup.ts`; a test keeps it equal to the route files in `aws/`, one function each, bound only to the secrets it reads). The site CDN on `web.<ENV_DOMAIN>` serves `dist/` and forwards `/api/*` and the page routes (`/v/*`, `/s/*`, `/og/*`, `/img/*`, `/sitemap.xml`, ...) to that API as a second CloudFront origin. The origin is an `attached` block that `cloudgear:generate` adds to the local `cloudgear.prototxt` (`scripts/attachedOrigins.mts`); cloudgear keeps it across later generates and replaces `${ENV_DOMAIN}` from the environment. API responses are not cached, and cookies, query strings and the body are forwarded.
* `ORIGIN_SECRET` is a long random string. It MUST be the same in `.env.cloudgear` and in `.env.prod` (stored in SSM at step 5). The site CDN sends it to the API as `x-origin-secret`. `aws/serve.ts` answers 403 to any request without it, so a direct call to the public `api.<ENV_DOMAIN>` cannot skip the site CDN's WAF, and `lib/client-ip.ts` takes the client from the second to last `x-forwarded-for` hop only when the secret matches. It ignores `cloudfront-viewer-address`, which would name the site CDN edge. Webhook URLs (Resend, Patreon) MUST point at `api.<ENV_DOMAIN>/api/webhooks/...`: senders cannot add `x-amz-content-sha256`, so each of those two routes runs on its own function with an unsigned URL (`authenticated: "none"` in `setup.ts`, `aws/resendWebhook.ts` and `aws/patreonWebhook.ts`) and each handler MUST verify the provider signature. The deploy-time copy is recorded in the cloudgear state, so keep the state bucket private.
* Store `S3_BUCKET`, `S3_REGION`, `IMG_CDN_BASE_URL` and `AUTH_SITE_ORIGIN` in SSM too; without them `/img` falls back to Vercel Blob and the auth origin falls back to the config value.
* Image storage on AWS: the functions use their own roles (`S3_USE_ROLE` in `setup.ts`), so SSM needs no storage keys. `S3_BUCKET` MUST be `cdn.prod.<ENV_DOMAIN>`. You MUST run `generate` through `bun run cloudgear:generate`; it completes the bucket name in the role policy. Vercel and GitHub Actions still use `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
* The API bundles `dist/index.html` when you run `generate`, and `cloudgear:site` keeps old hashed assets so those pages keep working until the next `generate` and `apply`. Prune `assets/` by hand after that.
* Response headers: every CDN, and the API routes attached to the site CDN, use AWS's managed `SecurityHeadersPolicy` (`setup.ts`, `scripts/attachedOrigins.mts`). To mirror the `headers` block of `vercel.json`, you MUST run `bun run cloudgear:headers`, put the printed `RESPONSE_HEADERS_POLICY_ID` in `.env.cloudgear`, then generate and apply again. The printed policy replaces the managed one on all of them. Run it again when those headers change. `generate` MUST come from a cloudgear with the `response_headers_policy` option (commit `5080745` or later).
* Known gaps to check before cutover: Cloudgear's fixed 10 second Lambda timeout against the longest cron job (a retry could run a job again) and HEAD on routes registered for GET only.
* Auth: the functions accept only the API CDN's signed requests (`authenticated: "iam"`). The router refuses requests without the origin secret, and every handler still authenticates itself (session, webhook signature, cron bearer). Only the two webhook functions accept unsigned calls. The cron Lambda is not behind the router and relies on its bearer.
* Store `DATABASE_READ_URL` in SSM too. It MAY equal `DATABASE_URL`; see `sql/README.md` for the read-only role.
* Store `CANONICAL_ORIGIN`, `RESEND_FROM_EMAIL` and `OPS_ALERT_EMAIL` in SSM with the other values (step 5); they are bound to the functions.
* Cutover: turn off the Vercel crons in `vercel.json` when the EventBridge schedules go live, or every job runs twice.

* DNS: `apply` upserts a CNAME for `api.<ENV_DOMAIN>` that points at the CloudFront distribution; remove any other record type for that name first.
* Step 7: it only reads from AWS and records state, and never changes cloud resources. If you already imported, import --all skips what is in state.
* `apply` refuses on: a missing required secret or env variable (step 5), a DNS conflict, or a cloudgear.env.json that doesn’t match the config (re-run step 6). --skip-env-check and --skip-dns-check bypass those; use them only if you know why.
* Step 10: if it stops partway, run the same command again, and it resumes.
* State lives in S3 (step 3b); `.cloudgear/state.json` is only a git-ignored local cache of it. Never use cloudgear for this project without the `cloudgear:*` scripts, which set the state location.
* Publishing the site: `bun run cloudgear:site` builds `dist/`, uploads it to `s3://web.<ENV_DOMAIN>` and invalidates the CDN.
