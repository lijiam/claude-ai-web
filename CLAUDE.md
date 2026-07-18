# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Membership / order-management platform: marketing website + user system + orders + admin panel. The actual Claude mirror service (account pool, reverse proxy, chat UI) is deployed elsewhere and is out of scope — this system only maintains the user → membership-expiry mapping and exposes `GET /api/membership/verify` for the external mirror site to check access.

Design spec (Chinese): `docs/superpowers/specs/2026-05-22-claude-ai-web-design.md`. Implementation plans: `docs/superpowers/plans/`. The design doc describes several modules (referral, tickets, coupons, announcements, stats, more payment channels) that are **not implemented yet** — check actual code before assuming a module exists. `packages/shared/` is mentioned in the README/design but does not exist yet either.

## Workspace layout

pnpm monorepo (Node ≥18, pnpm 10):

- `server/` — NestJS 10 + Prisma 5 (MySQL 8) + ioredis
- `apps/website/` — user-facing React 18 + Vite SPA, bilingual zh/en
- `apps/admin/` — admin React SPA (Chinese only): dashboard stats, users (search/ban), orders (manual mark-paid / per-day refund), card keys (batch generate/CSV/void), products CRUD; 系统设置 is still a placeholder

**UI stack (both apps, deliberate team-convention exception recorded in README):** Tailwind CSS v4 + vendored shadcn-style components — NOT Ant Design. Do not reintroduce antd.

## Commands

Root-level:
- `pnpm dev:server` / `pnpm dev:website` / `pnpm dev:admin` — dev servers (backend :3001, website :5173, admin :5174; both frontends proxy `/api` → :3001)
- `pnpm build:all` (or `build:server` / `build:website` / `build:admin`)
- `pnpm test:server` — server Jest suite

Server (via `pnpm --filter server ...`):
- `prisma:generate` — regenerate client after editing `server/prisma/schema.prisma`
- `prisma:migrate` — `prisma migrate dev` (requires `SHADOW_DATABASE_URL`)
- `prisma:seed` — upserts the two live plans (`max5x` ¥800/月, `max20x` ¥1600/月; design doc §15 D2) and hides legacy demo products
- Single test file: `pnpm --filter server exec jest --config test/jest-e2e.json test/order.e2e-spec.ts`
- Single case: append `-t 'name pattern'`

### Tests are destructive e2e tests

`server/test/*.e2e-spec.ts` boot the real `AppModule` against the MySQL/Redis from `server/.env`, and `test/helpers.ts#bootTestApp` **deletes all rows from every table and flushes the Redis DB** at suite start; `test/global-teardown.js` empties everything again after the run, so **a test run leaves the DB empty — re-run `prisma:seed` (and recreate any manual demo accounts) afterwards**. Only ever run tests against a disposable dev database. A running MySQL + Redis is required (nothing is mocked); Jest runs suites serially (`maxWorkers: 1`) because they share one DB. Register test users via `helpers.ts#registerTestUser` (registration needs an email code — it reads the code back from the `EmailCode` table). Avoid running the suite while the dev backend is mid-restart on the same DB — that can flake a suite.

Env setup: copy `server/.env.example` → `server/.env`. `DATABASE_URL` and `SHADOW_DATABASE_URL` must be two separate schemas.

## Backend architecture

Modules under `server/src/`: `auth`, `user`, `product`, `order`, `payment`, `cardkey`, `membership`, `feedback`, `admin`, `mailer`, plus `common/` (global Prisma/Redis modules, guards, `@CurrentUser()` decorator, `PASSWORD_POLICY`). Global prefix `api` — every route is served under `/api/...` except `GET /health`. Global `ValidationPipe({ whitelist: true, transform: true })`, so class-validator DTOs are the request contract.

Core flows to preserve:

- **Payment channel adapter** — the extension point for new payment methods. Implement `PaymentChannel` (`server/src/payment/channels/payment.channel.ts`): `code` + `charge(ctx) → { status, externalRef?, durationDaysGranted? }`, then register it in `PaymentService`'s constructor. Only `CardKeyChannel` exists today; personal-QR / Alipay / WeChat / Stripe / USDT are planned in the design doc.
- **Order state machine** in `OrderService`: `pending → paid` only via `markPaid(orderId, externalRef)`, which is idempotent (already-paid returns silently, other transitions throw). Any new channel or webhook must land on `markPaid`, then `MembershipService.extend(userId, days, level)` — this ordering is what keeps double-payment safe. `level` comes from the purchased product (`ChargeResult.levelGranted`) and is written to `User.level`; the mirror site distinguishes Max 5x / Max 20x by it.
- **Refunds** (封号按日退款, design doc §15 D3): `OrderService.refund` flips `paid → refunded` and records `metadata.refund`; amount = `floor(amountCents × remainingDays / durationDays × 0.9)` via exported `computeRefundCents` (admin UI mirrors it in `estimateRefund`). Bookkeeping only — no automated payout.
- **Admin API** (`/api/admin/*`): guarded by `JwtAuthGuard` + `AdminGuard` — allowlist is the `ADMIN_EMAILS` env (comma-separated). Endpoints: stats overview + `stats/series` (30-day GMV/orders/newUsers via raw SQL, UTC day buckets, paid-only), users list/ban, orders list/mark-paid/refund, products CRUD (delete blocked while referenced by orders/card keys — use `visible:false`), card key batches/keys/void, feedback list/reply. Manual mark-paid must stay pending-only (it extends membership itself; re-running would double-extend). Admin dashboard charts use echarts via `echarts/core` (tree-shaken — register new chart/component types in `echarts.use([...])`).
- **Membership verify** (`GET /api/membership/verify?email=`) — the one API consumed by the external mirror site, guarded by `InternalTokenGuard` comparing the `X-Internal-Token` header to `INTERNAL_API_TOKEN`. Don't change its response shape.
- **Mailer** is provider-switched by `MAILER_PROVIDER` env (`console` for dev — codes print to server logs; `resend` for real sends, requires `RESEND_API_KEY`) behind `MailerService` — never call a mail provider directly. Sender is `MAIL_FROM` (`service@fullapikey.com`; the domain must stay verified in Resend).

Auth: email+password (argon2) plus email-code login (`/auth/email-code` → `/auth/login-by-code`); JWT bearer via passport (`JwtAuthGuard` + `@CurrentUser()`). **Registration requires an email code** (purpose `register`; sending to an existing email 409s; 60s per-email cooldown via Redis `SET NX`). Password policy is `PASSWORD_POLICY` in `common/password.ts` (≥8 chars, letter+digit+symbol) — reused by RegisterDto and ChangePasswordDto (`POST /me/password`, current password required when one exists); the website mirrors the same regex client-side. Admin authz = `ADMIN_EMAILS` allowlist, not a role column.

Feedback (§15 D9, lean ticket): user `POST /feedback` + `GET /me/feedback`; admin list/reply under `/admin/feedback` — a reply overwrites the previous one and marks `resolved`.

## Frontend architecture

Both apps are Vite + React Router SPAs with an axios wrapper in `src/api/http.ts` that injects the JWT from localStorage and clears it on 401.

- **Prod vs dev deploy is detected at runtime**, not build time: `http.ts` and the router basename check `window.location.pathname.startsWith('/dev')` to pick `/api` vs `/api-dev` and basename `/` vs `/dev`. Vite `base` is set per build mode (`--mode dev-deploy` → `/dev/`, `/dev/admin/`). Keep all three in sync when touching routing.
- **Styling system**: Tailwind CSS v4 via `@tailwindcss/vite`; no `tailwind.config.js` — design tokens are CSS variables in each app's `src/index.css` mapped through `@theme inline` (shadcn semantic names: `bg-background`, `text-muted-foreground`, `border-border`, plus `brand-pink/red/blue`). Dark-only theme. Never hardcode hex in components — use the tokens. Display font is self-hosted Bricolage Grotesque (`font-display` utility, latin only; Chinese falls back to the system stack — no external font CDNs, they're unreliable in China).
- **UI components** live in `src/components/ui/` (button/input/card/badge/table/tabs/radio-group/skeleton/sonner…), vendored shadcn-style on Radix primitives + cva; icons are lucide-react, toasts are sonner (`toast.error(getApiErrorMessage(err, fallback))`). The two apps hold **intentional duplicate copies** (no packages/ui yet) — if you fix a shared component, sync both, e.g. `button.tsx`. Gotcha: `Button` with `asChild` uses Radix `Slot`, which requires exactly one child element — that's why the loading spinner is skipped in `asChild` mode.
- **Marketing pages** (Landing, Pricing) additionally use vendored react-bits animation components (`src/components/react-bits/` — Aurora, BlurText, SpotlightCard on ogl/gsap/motion) with the legacy `.lp-*`/`.nav-*` CSS kept in `index.css`. The Landing design is recent work — don't restyle it casually.
- **Website i18n**: all user-facing copy goes through react-i18next keys in `src/locales/{zh,en}.json` — always add both languages. The header has a zh/EN switcher; choice persists to `localStorage.lang`.
- `@/` path alias → `src/` (configured in both `vite.config.ts` and `tsconfig.json`).
- Auth state: zustand store in `src/store/auth.ts`.
- Dev servers can be launched via `.claude/launch.json` (backend :3001, website :5173, admin :5174).

## Deployment

Local build + rsync + PM2, one subdomain serving both envs (see `nginx.example.conf`):

- prod: website `/`, admin `/admin`, API `/api` → PM2 `claude-ai-web-backend-prod` on :3001
- dev: `/dev`, `/dev/admin`, `/api-dev` (nginx rewrites to `/api`) → `claude-ai-web-backend-dev` on :3011

`DEPLOY_HOST=user@host ./scripts/deploy-dev.sh` (or `deploy-prod.sh`) builds everything, rsyncs to `/var/www/claude-ai-web/{dev,prod}/`, then remotely runs `pnpm install --prod`, `prisma migrate deploy`, and a PM2 reload. Real `.env.dev` / `.env.prod` files live only on the server.

## Conventions

- Code style: no semicolons, single quotes, 2-space indent (backend and frontend alike). There is no ESLint/Prettier config — match surrounding code.
- Charts (when admin gets them): echarts + echarts-for-react per team convention — the antd exception does not extend to charts.
- Money is integer cents (`priceCents`, `amountCents`). Membership state is `User.level` + `User.membershipUntil`; status-like fields are plain strings, not enums.
- Docs/specs are written in Chinese; commit messages are English conventional-commit style (`feat(website): ...`).
