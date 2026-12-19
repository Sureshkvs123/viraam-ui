# VIRAAM · frontend monorepo

VIRAAM ("pause" in Hindi) is a coercion-aware circuit breaker for UPI payments. It protects people from
"digital arrest" scams. This repository holds **only the frontends**. They run on mock data now and switch
to the real bank gateway with one environment variable.

> Everything here is fictional. The names (Asha, Ravi), accounts (`*@mockupi`), money, keys and codes
> are sandbox values only. Do not add real names, phone numbers, bank details or secrets.

## Layout

```
apps/
  payer-mobile/     A · Payer app (Asha), a mobile-viewport web app, to be ported to Jetpack Compose
  trusted-mobile/   B · Trusted-contact app (Ravi), the same design system in its second role
  console/          C · Bank console (desktop, analyst / viewer)
  demo/             Demo index: mounts A, B, C and the design system (F) under one router
  trusted-web/      D · next round (README only)
  simulator/        E · next round (README only)
packages/
  ui/               Shared design system (tokens.json, Tailwind preset, components, onboarding steps)
  i18n/             en / te / hi strings and the <I18nProvider>, useI18n()
  api/              Typed client: mock adapter (default) + real adapter (REST + SSE)
frontend/           Launcher used only by the hosted preview (runs apps/demo on port 3000)
```

## Run

```bash
pnpm install          # Node 20+, pnpm 9+
pnpm dev              # demo index with every app, http://localhost:5100
pnpm dev:payer        # payer app alone,        http://localhost:5101
pnpm dev:trusted      # trusted-contact app,    http://localhost:5102
pnpm dev:console      # bank console,           http://localhost:5103
pnpm typecheck
pnpm build
```

Phones on the same Wi-Fi can open `http://<laptop-ip>:5101` (Vite runs with `host: true`).

### Demo accounts (mock only)

| Console user | Password | Can do |
|---|---|---|
| `analyst` | `demo` | everything, including Reset demo, Deny hold, Clear scam report, Revoke key, Sign checkpoint |
| `viewer`  | `demo` | read only |

## Mock vs real API

`packages/api` exposes one `api` object (`ApiClient` in `src/types.ts`).

- **Mock (default).** If `VITE_API_BASE_URL` is not set, `mockAdapter()` is used. It keeps realistic fictional
  data in `localStorage`, re-scores on the "bank side" (rules + model, takes the max), holds payments for 120 s,
  hash-chains an audit log with SHA-256, and syncs live events across browser tabs over `BroadcastChannel`.
  Open Asha, Ravi and the console in three tabs to watch a HOLD arrive, count down and resolve.
  Extra demo controls live on `api.demo` (`simulate('digital_arrest')`, `setOffline`, `setTamperNext`, `reset`, ...).
- **Real.** Create `apps/<app>/.env.local` with:

  ```
  VITE_API_BASE_URL=http://<laptop-ip>:4000
  ```

  `realAdapter()` then calls the gateway endpoints below and subscribes to live events with
  `POST /v1/events/ticket` → `GET /v1/events?ticket=` (SSE), reconnecting automatically.
  Browser clients sign with a sandbox WebCrypto ECDSA P-256 key; phones use the Android Keystore.

| Area | Endpoints |
|---|---|
| Auth / health | `POST /v1/auth/login`, `GET /health` |
| Payments | `GET /v1/payments?outcome=&status=`, `GET /v1/payments/:id`, `POST /v1/payments`, `POST /v1/payments/:id/confirm`, `POST /v1/payments/:id/cancel` |
| Holds | `POST /v1/holds/:holdId/resolve` |
| Events | `POST /v1/events/ticket`, `GET /v1/events?ticket=` |
| Contacts / scam list | `POST /v1/contacts/limit`, `POST /v1/reports`, `GET /v1/scamlist`, `POST /v1/admin/scamlist/clear` |
| Devices / keys | `GET /v1/devices`, `GET /v1/contacts`, `GET /v1/keys`, `POST /v1/admin/keys/:keyId/revoke`, `POST /v1/admin/invites` |
| Audit / diagnostics | `GET /v1/audit`, `GET /v1/audit/verify`, `GET /v1/requests`, `GET /v1/metrics` |

Assumed (not in the original list, adjust in `packages/api/src/real.ts` if your gateway differs):
`POST /v1/keys/rotate` (Rotate key) and `POST /v1/audit/checkpoint` (Sign checkpoint). The trusted-contact
lists are derived from `GET /v1/payments?status=AWAITING_CONTACT` and mapped to `HoldBrief`, so Ravi never
receives the payee name or the exact amount.

## Design system

- Strictly black, white and greys. `packages/ui/tokens.json` holds colours, radii, type scale, shadows, motion and
  touch targets for the Compose port; `tailwind-preset.cjs` feeds the same tokens to Tailwind.
- Status is never told by colour: **HOLD** solid black + lock, **STEP UP** outline + timer, **ALLOW** light grey + tick,
  **STOPPED / REJECTED** hatched + ban / shield-x.
- Type: Fraunces (display numerals and headlines), Figtree (UI), Noto Sans/Serif Telugu and Devanagari, JetBrains Mono.
- All sizes use `rem`, so layouts reflow at 200% text size. Every control has a label; paused payments are announced
  with `role="alert"` and read aloud with the Web Speech API in en-IN / te-IN / hi-IN.

## i18n

All strings live in `packages/i18n/src/{en,te,hi}.ts`. `te` and `hi` fall back to English for any missing key.
Evidence codes, flags and amount bands are translated through keys like `ev.SCREEN_SHARE_ACTIVE`,
`flag.PAYEE_REPORTED` and `band.10K_TO_1L`.
