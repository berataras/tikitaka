# Project working instructions

## Project map

The map standard for this repository is `docs/PROJECT_MAP.md`. Card templates and the rules for discovering areas, splitting cards and maintaining them are in that file. The entry to the map is `docs/map/index.md`. Write cards in English.

- On the first task, read `docs/PROJECT_MAP.md`. If there is no map, start one in the same task following the standard; do not wait for a separate "create the map" instruction. If the project is empty, record only the known requirements; do not invent code or architecture that does not exist.
- On later tasks, read `docs/map/index.md` first, then only the area and feature cards related to the task. If the standard is not in your current context, read `docs/PROJECT_MAP.md` before creating or changing a card.
- Use the map to reach the source code. Verify the code you are about to change, its contracts and its tests. If the map is thin or stale, widen the search as far as needed and correct the map with what you find.
- Before finishing a task that changes code or product behaviour, review the affected cards. If a purpose, boundary, entry point, contract or relation changed, update those cards in the same task. If only formatting or internal implementation changed, do not make needless doc changes.
- For a new feature, update the fitting card if one exists. Do not open a card for every folder, file, class or function. Do not repeat the same information in different cards.
- Verify sources and relations; mark what is unknown as unknown. Do not write that a review or a test run happened when it did not.
- At the end of a task, give a one-sentence status for the map: updated / reviewed, no change needed / incomplete and why. For a plain question with no new lasting information, skip this.

## Project skills

Skills that only make sense for this project live in this repository at `docs/skills/<skill-name>/SKILL.md`. Every agent uses the same folder; do not keep project skills in an agent-specific folder.

- Before starting a task, check `docs/skills/` for a relevant skill. When one applies, read its complete `SKILL.md` and resolve referenced files relative to that skill's folder.
- Skills that apply to any project are global and do not belong here. Do not copy global skills into this repository, and do not move project skills out of it.
- Add or change a project skill only when the user asks, and name the folder in English kebab-case.

## Working discipline

- Protect the user's existing work. Do not reorganise code or folders just to apply this template.
- Use the project's existing commands, tools and more specific scoped instructions. Do not invent a command, test, path or tool integration.
- Do map upkeep together with the task; do not re-read the whole repository or every card on each task.
- This file grants no extra permission to install packages, send data outside, commit, push or deploy. Follow the user's current instructions and the environment's permissions.

## tikitaka rules

- The name is always written in lowercase: `tikitaka`, also at the start of a sentence and as the macOS app name (`productName`, so the bundle is `tikitaka.app` and the DMGs are `tikitaka-<version>-<arch>.dmg`). This covers UI text in both languages, docs, the website and release titles. Code identifiers keep their own casing rules (for example `TTikitakaApi`).
- tikitaka is a macOS desktop app built with Electron. Everything is TypeScript (strict, never `any`, no type casts; follow the shared `typescript` skill: `I`/`T` prefixes, types in `*.types.ts` files).
- Folders: `main/` is the Electron main process and preload (compiled by `tsc -p tsconfig.main.json`), `src/` is the React 19 renderer (built by Vite from `src/index.html`), `shared/` holds the pattern rules and IPC types that both sides import. Build output goes to `out/` (git-ignored); the packaged app maps `out/` to the asar root, so the agent bridge stays at `app.asar/main/mcp/bridge.js`.
- The renderer runs with `contextIsolation: true` and `nodeIntegration: false`. It reaches the main process only through `window.tikitaka` from `main/preload.ts` (IPC, typed by `shared/ipc.types.ts`). The preload may import only `electron` (sandbox). Do not add Node access to the renderer.
- Patterns are owned by the main process and stored in `<userData>/patterns.json`, or in the user's account when signed in (see the [account card](docs/map/account/index.md); the server is in the private `tikitaka-pro` repository). The same renderer also runs in the browser (`npm run build:web`), where `window.tikitaka` is created by `src/web/main.tsx` instead of the preload. The renderer changes them only through `patternStore` (`src/patterns/pattern-store.ts`): `update` for in-progress edits, `persist` to save. Metronome settings and the selected pattern stay in `localStorage` (UI state only).
- Timing-critical code stays outside React: the audio engine (`src/audio/metronome-engine.ts`) is a plain class, and playheads / beat lights are driven from `requestAnimationFrame` against the audio clock. Do not schedule sound from React state.
- Code style: no comments in the source, small modules, function components, plain React state and `useSyncExternalStore` stores (no Redux), `clsx` for conditional class names, icons from `lucide-react` (only icons Lucide does not have live in `src/features/editor/icons.tsx`), English identifiers. Do not add abstractions that have a single caller.
- Motion: use the `--ease-out` token in `src/styles.css`, animate `transform` / `opacity` only, keep UI motion under 300 ms, and respect `prefers-reduced-motion`. Keyboard-driven and high-frequency actions (tab switches, shortcuts) stay unanimated.
- Every user-facing text in the window goes through `useI18n().t` (`src/i18n/dictionary.ts`) and needs both an `en` and a `tr` entry (the `tr` table is typed against `en`, so a missing key fails the type check). English is the default. MCP tools, their errors and pattern data stay English.
- Agent integration decisions and the MCP tool contract are in `docs/agent-integration.md`. Keep that file and the map in step when tools, transport or supported agents change.
- Releases: bump `version` in `package.json`, run `APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist` (signed and notarized, see the app shell card), publish both DMGs (`arm64`, `x64`) as a GitHub release `v<version>` on `berataras/tikitaka`. Commit, push, tag and publish only after the user asks.
- There is no automated test suite or linter. `npm run typecheck` and `npm run build` must pass; run the app with `npm start` (or `npm run dev` for hot reload). Verification and release steps are in the [app shell card](docs/map/app-shell/index.md).

As the project grows, add only lasting, project-specific working rules here. Keep architecture and feature descriptions under `docs/map/`.
