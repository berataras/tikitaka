---
schema: 1
id: area.app-shell
kind: area
parent: project
status: active
summary: "Electron main entry, window, preload IPC surface, TypeScript / Vite build, packaging and GitHub releases."
read_when:
  - "window, Dock icon, single instance, app startup order"
  - "preload / window.tikitaka API, new IPC channel"
  - "build, tsconfig, Vite, dev server, out/ folder"
  - "DMG, version bump, release, install"
owns:
  - "main/index.ts"
  - "main/preload.ts"
  - "shared/errors.ts"
  - "shared/ipc.types.ts"
  - "src/main.tsx"
  - "src/App.tsx"
  - "src/index.html"
  - "package.json"
  - "tsconfig.json"
  - "tsconfig.main.json"
  - "vite.config.mts"
  - "build/"
entrypoints:
  - "main/index.ts#createWindow"
  - "main/index.ts#loadRenderer"
  - "main/preload.ts#api"
  - "src/App.tsx#App"
  - "package.json#build"
sources:
  - "README.md#Build a .dmg"
relations:
  - to: area.patterns
    type: uses
    reason: "Startup creates the pattern service before the first window and registers its IPC."
    evidence: "main/index.ts#app.whenReady"
  - to: area.agent-integration
    type: uses
    reason: "Startup registers agent IPC and starts the MCP socket with the pattern service."
    evidence: "main/index.ts#startMcpSocket"
checks:
  - "npm run typecheck"
  - "npm run build"
  - "npm start"
  - "APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist"
---

# App shell

Starts the app, owns the single window and the `window.tikitaka` IPC surface, builds the TypeScript sources and turns the repo into signed DMGs for release. It does not hold product logic.

Parent card: [tikitaka](../index.md)

## Flow and contract
1. `app.requestSingleInstanceLock()`; a second launch only focuses the window.
2. On ready: local pattern service `init()` → pattern hub → account restore (switches to the account service when a token is stored) → pattern, account and agent IPC → window → MCP socket (`version` from `app.getVersion()`).
3. `loadRenderer` loads `out/renderer/index.html`, or `TIKITAKA_DEV_URL` (the Vite dev server) in `npm run dev`, retrying until the server answers.
4. `main/preload.ts` exposes `tikitaka.platform` (`'desktop'`), `tikitaka.patterns`, `tikitaka.agents` and `tikitaka.account` (shape in `shared/ipc.types.ts`); every result is `unknown` and the renderer validates it. Nothing else reaches Node.
5. `src/App.tsx` keeps all three views mounted (Metronome always visible underneath; Drum Editor and Settings are fixed overlays toggled with `hidden`), as the CSS expects.

## Build layout
- `tsc -p tsconfig.main.json` compiles `main/` and `shared/` to CommonJS in `out/main`, `out/shared`. `vite build` builds `src/` to `out/renderer` (`base: './'` for `file://`). `out/` is git-ignored.
- `package.json#main` is `out/main/index.js` for `npm start`. electron-builder copies `out/` to the asar root and sets `extraMetadata.main` to `main/index.js`, so the packaged bridge path stays `app.asar/main/mcp/bridge.js` and old agent configs keep working.
- `npm run build:web` (`vite --mode web`) builds the same renderer for the browser into `out/web` (or `TIKITAKA_WEB_OUT`); `src/main.tsx` and `src/web/main.tsx` both call `mount()` from `src/mount.tsx`.
- `npm run dev` (`vite --mode desktop`) starts the dev server and launches Electron from a small Vite plugin; the CSP meta tag is removed only in the dev server.
- tikitaka's own code is under the PolyForm Shield License 1.0.0 (`LICENSE.md`, `license` in `package.json`); `LICENSE.md` is packed into the app. Bundled third-party licenses live in `src/public/licenses/`.
- Renderer packages (`react`, `react-dom`, `vexflow`, `@base-ui/react`, `@dnd-kit/*`, `clsx`, `lucide-react`) are bundled, so they are `devDependencies`; only `@modelcontextprotocol/sdk` and `zod` ship as `dependencies`.

## Rules to keep
- The pattern service must be initialised before the window loads: the renderer reads patterns synchronously at startup (`patterns:load`).
- The preload runs sandboxed: it may import only `electron` (type imports are fine).
- `build.files` must keep `out/` mapped to `.`, plus `build/icon.png` and `package.json`.
- Release steps: bump `version` in `package.json` (and `npm install --package-lock-only`), `APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist` → `dist/tikitaka-<version>-arm64.dmg` and `-x64.dmg`, then `gh release create v<version>` with both DMGs and notes in the style of earlier releases.
- Signing: electron-builder picks the "Developer ID Application" certificate from the login keychain and notarizes through the `notarytool` keychain profile `tikitaka` (no secrets in the repo). Without the env var the build is signed but not notarized. Codesign and notarization need network access and take several minutes. Check with `spctl -a -vvv -t install dist/mac-arm64/tikitaka.app` (expect `source=Notarized Developer ID`) and `xcrun stapler validate`. The DMG itself is not signed; the stapled app inside is what Gatekeeper checks. Releases before 1.6.0 were deleted on GitHub on 2026-12-01 as a one-off cleanup (not a rule); their tags (`v0.1.0`…`v1.5.0`) stay.
- For an unsigned local check of the bundle: `npx electron-builder --mac dir --arm64 -c.mac.identity=null -c.directories.output=<tmp>`.
- Manual testing without touching real data: run Electron with `--user-data-dir=<tmp>`, `TIKITAKA_SOCKET=<short path>` and `TIKITAKA_AGENT_HOME=<tmp>`; add `TIKITAKA_API_URL=http://localhost:3200` to use a local API.

## Links
- [Patterns](../patterns/index.md)
- [Agent integration](../agent-integration/index.md)
