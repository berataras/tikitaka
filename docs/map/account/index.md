---
schema: 1
id: area.account
kind: area
parent: project
status: active
summary: "Optional Google or Apple account: the Sign in / Account tab, username, desktop sign-in through the browser, moving local patterns to the account, the offline queue and the web client that runs the same renderer."
read_when:
  - "sign in, sign out, delete account, Google, Apple, username, avatar, Account tab"
  - "account patterns, sync, offline bar, pending changes"
  - "web app, app.usetikitaka.com, api.usetikitaka.com, web build, src/web"
  - "TIKITAKA_API_URL, account-token, account-cache.json"
owns:
  - "main/account/"
  - "main/patterns/pattern-hub.ts"
  - "shared/account.types.ts"
  - "shared/account-repository.ts"
  - "shared/api-client.ts"
  - "src/account/"
  - "src/features/account/"
  - "src/web/"
entrypoints:
  - "main/account/account.ts#createAccount"
  - "main/account/browser-sign-in.ts#waitForBrowserSignIn"
  - "main/patterns/pattern-hub.ts#createPatternHub"
  - "shared/account-repository.ts#createAccountRepository"
  - "shared/api-client.ts#createApiClient"
  - "src/web/main.tsx#boot"
sources:
  - "berataras/tikitaka-pro docs/map/api/index.md (decisions and server API)"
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

Parent card: [tikitaka](../index.md)

## Flow and contract
1. Desktop sign-in: `waitForBrowserSignIn` opens `<api>/desktop/sign-in?port&state&provider` in the system browser and waits on `127.0.0.1:<port>/callback` (5 min). The one-time code is exchanged at `POST /desktop/token` for a desktop token, stored with `safeStorage` in `<userData>/account-token`.
2. First sign-in moves every local pattern to the account (`POST /patterns/import`), then empties `patterns.json`. There is no two-way sync between local and account data.
3. Signed in, `createPatternHub` swaps the service to one backed by `createAccountRepository`: items are cached in `<userData>/account-cache.json`, each change is queued (`PUT` / `DELETE /patterns/:id`) and sent in order. Last save wins. The account is read on start, on window focus and every 10 s; remote items replace local ones only when no change is waiting. Network failures set `sync: 'offline'`, retried every 5 s; the renderer shows the offline bar.
4. Sign-out revokes the desktop token, deletes the token and cache files and swaps back to an empty local store (a fresh install). Unsent changes are lost after a warning. A 401 does the same without the server call.
5. UI: `App` puts a fourth tab after Settings (⌘4). Signed out it is "Sign in" and opens `SignInCard` (same layout as the web `/sign-in`). It has "Continue with Google" and "Continue with Apple" (white Apple style with the Apple logo, same 44 px pill, both 280 px wide in `.auth-buttons`); each starts the browser flow above with its provider (`/desktop/sign-in?…&provider=google|apple`), and the web page starts that provider at once. `account:sign-in` takes the provider (anything but `apple` is `google`). The `.auth-*` block in `src/styles.css` is a copy of the one in `tikitaka-pro` `app/globals.css` (Apple custom-button proportions: 44 px pill, 19 px semibold title, Apple's official "Left-aligned Black Small" logo path drawn at the full 44 px button height, reduced-motion rule); change both together. Apple's server side (Services ID `com.tikitaka.signin`, return URL `https://api.usetikitaka.com/auth/callback/apple`, domain `api.usetikitaka.com`, `APPLE_*` variables, token revocation on account deletion) is in the `tikitaka-pro` API card. Signed in the tab shows only the avatar (Google image, else the first letter) and opens `AccountView`: profile, `UsernameCard`, Sign out and Delete account. Links with `target="_blank"` open in the system browser through `setWindowOpenHandler`.
6. Username: every account has a unique `username` (default `tiki-NNNN`, set by the server). `PATCH /me { username }` changes it; the repository's `updateUsername` stores the new user and returns `invalid`, `taken`, `offline` or `failed`, which IPC passes as a plain value so the renderer can translate it. Rule: 3–20 characters, `[a-z0-9_-]`, starting with a letter or digit (checked in `UsernameCard` and on the server). The desktop re-reads `/me` on start and on window focus so a name changed elsewhere shows up.
7. Web: `npm run build:web` (`vite --mode web`) builds the same renderer with `src/web/main.tsx` as entry and `base: '/app/'`. It calls the API (`VITE_API_URL`, set by `vite.config.mts` for web builds, default `https://api.usetikitaka.com`; also added to the page's CSP `connect-src`), checks `/me` (cookie session sent with `credentials: 'include'`, else `/sign-in` on the app host), runs the same service and account repository in the browser (cache in `localStorage`) and installs `window.tikitaka` with `platform: 'web'` and a `tokens` API instead of `agents`.

## Rules to keep
- API base URL: `https://api.usetikitaka.com` (Express app in `tikitaka-pro` `apps/api`), overridden with `TIKITAKA_API_URL` on desktop and `VITE_API_URL` for web builds. Local server: `http://localhost:3200`.
- `shared/account-repository.ts` is used by both the Electron main process and the browser; keep it free of Node and DOM APIs (only `fetch`, timers and the injected cache store).
- The renderer branches on `window.tikitaka.platform` only in `SettingsView` (agents panel) and through the `account` API; keep other code platform-free. The web always has a user, so it never shows the Sign in card.
- `SignInCard` and the web `/sign-in` page share one design; keep the `.auth-*` block in `src/styles.css` and in `tikitaka-pro` `app/globals.css` identical, rule for rule.
- The renderer CSP allows images from `https://*.googleusercontent.com` for avatars; keep it in step if another sign-in provider is added. Apple gives no profile image (the avatar falls back to the first letter), so it needs no CSP entry.

## Links
- [Patterns](../patterns/index.md)
- [Settings and language](../settings/index.md)
