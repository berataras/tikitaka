---
schema: 1
id: area.account
kind: area
parent: project
status: active
summary: "Optional Google account: desktop sign-in through the browser, moving local patterns to the account, the offline queue and the web client that runs the same renderer."
read_when:
  - "sign in, sign out, delete account, Google"
  - "account patterns, sync, offline bar, pending changes"
  - "web app, app.usetikitaka.com, web build, src/web"
  - "TIKITAKA_API_URL, account-token, account-cache.json"
owns:
  - "main/account/"
  - "main/patterns/pattern-hub.ts"
  - "shared/account.types.ts"
  - "shared/account-repository.ts"
  - "shared/api-client.ts"
  - "src/account/"
  - "src/web/"
entrypoints:
  - "main/account/account.ts#createAccount"
  - "main/account/browser-sign-in.ts#waitForBrowserSignIn"
  - "main/patterns/pattern-hub.ts#createPatternHub"
  - "shared/account-repository.ts#createAccountRepository"
  - "shared/api-client.ts#createApiClient"
  - "src/web/main.tsx#boot"
sources:
  - "berataras/tikitaka-pro docs/map/accounts/index.md (decisions and server API)"
relations:
  - to: area.patterns
    type: uses
    reason: "Signed in, the pattern service writes through the account repository instead of patterns.json."
    evidence: "main/account/account.ts#openSession"
checks:
  - "npm run typecheck"
  - "npm run build"
  - "npm run build:web"
---

# Account

Signing in is optional on desktop and required on the web. The server (accounts, Postgres, HTTP MCP) lives in the private `tikitaka-pro` repository; this repository holds the clients.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. Desktop sign-in: `waitForBrowserSignIn` opens `<api>/desktop/sign-in?port&state` in the system browser and waits on `127.0.0.1:<port>/callback` (5 min). The one-time code is exchanged at `POST /api/desktop/token` for a desktop token, stored with `safeStorage` in `<userData>/account-token`.
2. First sign-in moves every local pattern to the account (`POST /api/patterns/import`), then empties `patterns.json`. There is no two-way sync between local and account data.
3. Signed in, `createPatternHub` swaps the service to one backed by `createAccountRepository`: items are cached in `<userData>/account-cache.json`, each change is queued (`PUT` / `DELETE /api/patterns/:id`) and sent in order. Last save wins. The account is read on start, on window focus and every 10 s; remote items replace local ones only when no change is waiting. Network failures set `sync: 'offline'`, retried every 5 s; the renderer shows the offline bar.
4. Sign-out revokes the desktop token, deletes the token and cache files and swaps back to an empty local store (a fresh install). Unsent changes are lost after a warning. A 401 does the same without the server call.
5. Web: `npm run build:web` (`vite --mode web`) builds the same renderer with `src/web/main.tsx` as entry and `base: '/app/'`. It checks `/api/me` (cookie session, else `/sign-in`), runs the same service and account repository in the browser (cache in `localStorage`) and installs `window.tikitaka` with `platform: 'web'` and a `tokens` API instead of `agents`.

## Rules to keep
- API base URL: `https://app.usetikitaka.com`, overridden with `TIKITAKA_API_URL` for local servers.
- `shared/account-repository.ts` is used by both the Electron main process and the browser; keep it free of Node and DOM APIs (only `fetch`, timers and the injected cache store).
- The renderer branches on `window.tikitaka.platform` only in `SettingsView` (agents panel) and through the `account` API; keep other code platform-free.

## Links
- [Patterns](../patterns/index.md)
- [Settings and language](../settings/index.md)
