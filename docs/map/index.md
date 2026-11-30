---
schema: 1
id: project
kind: project
status: active
summary: "macOS desktop metronome and drum editor (Electron, React, TypeScript) that AI agents can also edit over MCP."
---

# Tikitaka

Tikitaka gives drummers and musicians a precise metronome with practice tools and a step-grid drum editor with live notation. Since 1.1.0 an AI agent can create and edit drum patterns through a built-in MCP server. The code is TypeScript: an Electron main process in `main/`, a React renderer in `src/` and shared pattern rules in `shared/`.

## Organisation
Grouping: capability. Reason: one Electron app whose code splits by what it does (timing, editing, pattern storage, agent access, app shell) rather than by separate deployables. The renderer folders follow the same split (`src/features/metronome`, `src/features/editor`, `src/features/settings`).

## Areas
| Area | Responsibility and when to read it | Card |
| --- | --- | --- |
| App shell | Electron window, preload IPC bridge, TypeScript / Vite build, packaging and releases; read for build, release or window issues. | [App shell](app-shell/index.md) |
| Metronome | Metronome UI, practice tools, backing grooves and the shared audio engine; read for timing or sound work. | [Metronome](metronome/index.md) |
| Drum Editor | Step grid, notation, bar arranger and pattern playback in the window; read for editor behaviour. | [Drum Editor](drum-editor/index.md) |
| Patterns | Pattern rules, validation, storage in `patterns.json` and the renderer store; read for data or format changes. | [Patterns](patterns/index.md) |
| Account | Sign in / Account tab and username, optional Google sign-in, moving local patterns to the account, offline queue, and the web build of the renderer; read for login, sync or web work. | [Account](account/index.md) |
| Agent integration | MCP server, stdio bridge, Unix socket, agent config writers; read for anything agents touch. | [Agent integration](agent-integration/index.md) |
| Settings and language | Tab switching, the Settings tab and English / Turkish texts; read for tabs, settings or any UI text. | [Settings and language](settings/index.md) |

## Cross-area view
```mermaid
graph LR
  agents[Agent integration] -->|calls| patterns[Patterns]
  editor[Drum Editor] -->|calls| patterns
  editor -->|uses| metronome[Metronome / audio engine]
  metronome -->|reads| patterns
  shell[App shell] -->|uses| patterns
  shell -->|uses| agents
  settings[Settings and language] -->|calls| editor
  settings -->|calls| agents
  account[Account] -->|uses| patterns
  shell -->|uses| account
  settings -->|calls| account
```

## Shared resources
- Run, build and release steps: [App shell](app-shell/index.md).
- Agent integration decisions and tool contract: `docs/agent-integration.md`.
- User-facing overview: `README.md`.
- Domain: `usetikitaka.com` (Cloudflare Registrar and DNS). The landing page, the web app (`app.usetikitaka.com`) and the API (`api.usetikitaka.com`) are built and hosted from the private `berataras/tikitaka-pro` repository.

## Scope and open points
- All six areas were re-checked against the code on `react-migration` (React + TypeScript rewrite after 1.2.0). Feature cards exist only for agent integration, where the moving parts are separate.
- There is no automated test suite; `checks` fields list `npm run typecheck`, `npm run build` and manual runs only.
