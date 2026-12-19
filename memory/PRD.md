# VIRAAM frontend — PRD

## Original problem statement
Build the complete FRONTEND (UI only) for VIRAAM, a coercion-aware circuit breaker for UPI payments ("digital arrest" scam protection). One pnpm monorepo: apps/payer-mobile, apps/trusted-mobile, apps/console, apps/trusted-web, apps/simulator, packages/ui, packages/i18n (en/te/hi), packages/api (mock adapter default + real adapter via VITE_API_BASE_URL with REST + SSE). Strict black & white premium fintech style (Dribbble-like), tokens.json for Jetpack Compose port, router with every page + demo index, README. Fictional data only (Asha, Ravi, @mockupi).

## User choices
- Phase 1: payer app + trusted-contact app + console + design system. Trusted web app (D) and simulator (E) next round.
- Hand-coded black-ink SVG illustrations.
- One demo index linking every app in the preview.

## Architecture
- pnpm workspace (node-linker=hoisted), React 18 + TS + Vite 5 + Tailwind 3 preset from packages/ui/tokens.json.
- apps/demo mounts PayerApp(/payer), TrustedApp(/trusted), ConsoleApp(/console), DesignSystem(/design). /app/frontend/package.json only launches apps/demo on :3000 for preview.
- packages/api: types.ts, scoring.ts (evidence, rules, model stand-in, policy), mock.ts (localStorage + BroadcastChannel cross-tab live events, 120 s hold expiry, SHA-256 audit chain, rate limit 6/min), real.ts (fetch + SSE ticket), signing.ts (WebCrypto ECDSA P-256 sandbox key).

## Implemented (2026-12-19)
- Payer: 5-step onboarding, Home (live sensor card, avatar row, demo controls), Pay (keypad, huge amount), New payee, Deciding, Sent (ALLOW), Take a moment (STEP_UP, 15 s ring, TTS), Paused (HOLD, black, 120 s ring, aria alert, TTS), Stopped (report scam, 1930), Rejected/Offline/Rate-limited, History filters, Settings, Invite QR.
- Trusted: onboarding with scan-first step 4 + viewfinder, Family protection home (listening pill, pending black cards, empty state), Limit card (semicircle gauge + slider), Decisions timeline, Decide screen (band only), Done, Settings.
- Console: login analyst/viewer, header metrics, live stream decision cards (evidence/flags, risk bars, top reasons, 6 checks, rule, push time, txn, key/TEE, Deny hold), History table w/ filters+search, Scam list, Devices & keys (revoke, enrolment code + QR), Audit log (verify INTACT/BROKEN, sign checkpoint, tamper demo), Wire log (JSON viewer).
- Design system page, tokens.json, README.

## Backlog
- P1: D Trusted-contact web app; E Payer simulator (phone frame + stayed-on-phone vs sent-to-bank panel).
- P2: real camera QR decoding, Compose port notes per screen, visual regression tests.
