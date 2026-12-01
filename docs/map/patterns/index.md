---
schema: 1
id: area.patterns
kind: area
parent: project
status: active
summary: "Pattern format and validation, main-process service and file storage, renderer store and localStorage migration."
read_when:
  - "pattern format, instruments, divisions, limits"
  - "validation errors for agents"
  - "patterns.json, saving, revision conflicts"
  - "localStorage migration from 1.0.0"
  - "repository interface, account storage"
owns:
  - "shared/pattern-core.ts"
  - "shared/pattern.types.ts"
  - "src/patterns/"
  - "main/patterns/"
entrypoints:
  - "shared/pattern-core.ts#fixPattern"
  - "shared/pattern-core.ts#validatePattern"
  - "shared/pattern-service.ts#createPatternService"
  - "main/patterns/local-repository.ts#createLocalRepository"
  - "main/patterns/ipc.ts#registerPatternIpc"
  - "src/patterns/pattern-store.ts#patternStore"
sources:
  - "docs/agent-integration.md#Decisions"
relations: []
checks:
  - "npm run typecheck"
  - "npm start"
---

# Patterns

One source of truth for drum patterns: rules and types in `shared/`, data owned by the main-process service, and a renderer store (`patternStore`) that saves through IPC.

Parent card: [tikitaka](../index.md)

## Flow and contract
1. A pattern is `IPattern`: `{ id, name, bpm, beats, spb, revision, bars: [{ tracks: { <key>: '.xXg…' }, sticking: '.RL…' }] }`; each string has `beats * spb` steps.
2. `fixPattern(unknown)` turns any stored or received value into a full `IPattern` (missing tracks filled, values clamped, an id generated if absent). Everything read from disk or IPC goes through it.
3. `PatternService.save` normalises with `fixPattern`, bumps `revision`, writes all items through the repository and notifies listeners with a `source`.
4. `createPattern` / `updatePattern` (agents) run `validatePattern` first and fail with a readable list; `update` needs the expected revision.
5. Changes whose source is not `ui` are broadcast to the window as `patterns:changed`; `patternStore` replaces its items and calls `onExternalChange` listeners.
6. `patternStore` holds `{ items, activeId }` for `useSyncExternalStore`. `update` changes memory only; `persist` also saves and then copies back the new `revision`. `create(bpm, name, content?)` adds a starter pattern (or the given `beats` / `spb` / `bars`, used by Duplicate) and saves it once. `create`, `remove` and `setActive` keep `localStorage['tikitaka-active-pattern']` in step.
7. `LocalRepository` writes `<userData>/patterns.json` atomically (temp file + rename, serialised writes). Signed in, the main process routes everything through `createPatternHub`, which swaps between the local service and the account service (see [Account](../account/index.md)); a swap is broadcast with source `sync`.

## Rules to keep
- Migration: when `patterns.json` does not exist, the renderer sends the old `localStorage['tikitaka-patterns']` items once (`importLegacy`); the old key stays as a backup. Never import again once the file exists.
- Limits come from `shared/pattern-core.ts` only (beats 1–16, spb 2/3/4/6, bpm 30–300, 64 bars); UI, tools and docs must not hard-code other values.
- The service lives in `shared/` (also used by the private server and the web client). Storage is injected as `IPatternRepository` (`load`, `write(items, change)` where `change` is `upsert` / `remove` / `all`); the local file repository ignores `change`, the account and server repositories use it. The service and tools must not know where data lives.
- `shared/` must stay free of Node, Electron and DOM APIs: it is compiled for the main process and bundled into the renderer.

## Links
- Used by: [Drum Editor](../drum-editor/index.md), [Metronome](../metronome/index.md), [Agent integration](../agent-integration/index.md), [App shell](../app-shell/index.md).
