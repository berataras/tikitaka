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

## Tikitaka rules

- Tikitaka is a macOS desktop app built with Electron (`main.js`, `preload.js`) and plain browser JavaScript in `src/` (no framework, no bundler, no TypeScript). Renderer scripts are loaded in order by `<script>` tags in `src/index.html` and share globals such as `PatternCore`, `PatternStore`, `MetronomeEngine` and `PatternEditor`.
- The renderer runs with `contextIsolation: true` and `nodeIntegration: false`. It reaches the main process only through `window.tikitaka` from `preload.js` (IPC). Do not add Node access to the renderer.
- Main-process code lives in `main/` (pattern service, MCP server and bridge, agent config writers, player). `src/pattern-core.js` is the one module shared by both sides; it works as a `<script>` global and as a CommonJS module.
- Patterns are owned by the main process and stored in `<userData>/patterns.json`. The renderer must save through `PatternStore.persist(pattern)`, never by writing `localStorage` directly. Metronome settings and the selected pattern stay in `localStorage` (UI state only).
- Code style: no comments in the source (they were removed on purpose in 1.0.0), small object-literal modules or factory functions, English identifiers.
- Every user-facing text in the window goes through `I18n.t` / `data-i18n` (`src/i18n.js`) and needs both an `en` and a `tr` entry. English is the default. MCP tools, their errors and pattern data stay English.
- Agent integration decisions and the MCP tool contract are in `docs/agent-integration.md`. Keep that file and the map in step when tools, transport or supported agents change.
- Releases: bump `version` in `package.json`, run `APPLE_KEYCHAIN_PROFILE=tikitaka npm run dist` (signed and notarized, see the app shell card), publish both DMGs (`arm64`, `x64`) as a GitHub release `v<version>` on `berataras/tikitaka`. Commit, push, tag and publish only after the user asks.
- There is no automated test suite or linter. Verification commands and release steps are in the [app shell card](docs/map/app-shell/index.md).

As the project grows, add only lasting, project-specific working rules here. Keep architecture and feature descriptions under `docs/map/`.
