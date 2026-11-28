---
schema: 1
id: area.app-shell
kind: area
parent: project
status: active
summary: "Electron main entry, window, preload IPC surface, packaging and GitHub releases."
read_when:
  - "window, Dock icon, single instance, app startup order"
  - "preload / window.tikitaka API, new IPC channel"
  - "build, DMG, version bump, release, install"
owns:
  - "main.js"
  - "preload.js"
  - "package.json"
  - "build/"
entrypoints:
  - "main.js#createWindow"
  - "main.js#getWindow"
  - "preload.js#tikitaka"
  - "package.json#build"
sources:
  - "README.md#Build a .dmg"
relations:
  - to: area.patterns
    type: uses
    reason: "Startup creates the pattern service before the first window and registers its IPC."
    evidence: "main.js#app.whenReady"
  - to: area.agent-integration
    type: uses
    reason: "Startup registers agent IPC and starts the MCP socket with the pattern service and player."
    evidence: "main.js#startMcpSocket"
checks:
  - "npm start"
  - "APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist"
  - "node --check <file>"
---

# App shell

Starts the app, owns the single window and the `window.tikitaka` IPC surface, and turns the repo into unsigned DMGs for release. It does not hold product logic.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. `app.requestSingleInstanceLock()`; a second launch only focuses the window.
2. On ready: pattern service `init()` → pattern IPC → agent IPC → window → MCP socket.
3. `getWindow()` recreates and waits for the window when an agent needs it (play/stop).
4. `preload.js` exposes `tikitaka.patterns`, `tikitaka.agents`, `tikitaka.player`; nothing else reaches Node.

## Rules to keep
- The pattern service must be initialised before the window loads: the renderer reads patterns synchronously at startup (`patterns:load`).
- Release steps: bump `version` in `package.json` (and `npm install --package-lock-only`), `APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist` → `dist/Tikitaka-<version>-arm64.dmg` and `-x64.dmg`, then `gh release create v<version>` with both DMGs and notes in the style of earlier releases.
- Signing: electron-builder picks the "Developer ID Application" certificate from the login keychain and notarizes through the `notarytool` keychain profile `tikitaka` (no secrets in the repo). Without the env var the build is signed but not notarized. Codesign and notarization need network access and take several minutes. Check with `spctl -a -vvv -t install dist/mac-arm64/Tikitaka.app` (expect `source=Notarized Developer ID`) and `xcrun stapler validate`. The DMG itself is not signed; the stapled app inside is what Gatekeeper checks. The 1.2.0 release assets were replaced with signed builds; earlier releases stay unsigned.
- `package.json#build.files` must list every runtime folder (`main/**/*`, `src/**/*`); runtime npm packages (`@modelcontextprotocol/sdk`, `zod`) go in `dependencies`.

## Links
- [Patterns](../patterns/index.md)
- [Agent integration](../agent-integration/index.md)
