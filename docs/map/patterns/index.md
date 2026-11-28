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
  - "future cloud storage / CloudRepository"
owns:
  - "src/pattern-core.js"
  - "src/patterns.js"
  - "main/patterns/"
entrypoints:
  - "src/pattern-core.js#fixPattern"
  - "src/pattern-core.js#validatePattern"
  - "main/patterns/pattern-service.js#createPatternService"
  - "main/patterns/local-repository.js#createLocalRepository"
  - "main/patterns/ipc.js#registerPatternIpc"
  - "src/patterns.js#PatternStore"
sources:
  - "docs/agent-integration.md#Decisions"
relations: []
checks:
  - "npm start"
---

# Patterns

One source of truth for drum patterns: rules in `pattern-core.js`, data owned by the main-process service, and a renderer cache (`PatternStore`) that saves through IPC.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. A pattern is `{ id, name, bpm, beats, spb, revision, bars: [{ tracks: { <key>: '.xXg…' }, sticking: '.RL…' }] }`; each string has `beats * spb` steps.
2. `PatternService.save` normalises with `fixPattern`, bumps `revision`, writes all items through the repository and notifies listeners with a `source`.
3. `createPattern` / `updatePattern` (agents) run `validatePattern` first and fail with a readable list; `update` needs the expected revision.
4. Changes whose source is not `ui` are broadcast to the window as `patterns:changed`.
5. `LocalRepository` writes `<userData>/patterns.json` atomically (temp file + rename, serialised writes).

## Rules to keep
- Migration: when `patterns.json` does not exist, the renderer sends the old `localStorage['tikitaka-patterns']` items once (`importLegacy`); the old key stays as a backup. Never import again once the file exists.
- Limits come from `PatternCore` only (beats 1–16, spb 2/3/4/6, bpm 30–300, 64 bars); UI, tools and docs must not hard-code other values.
- The repository interface (`load`, `saveAll`) is the seam for a future `CloudRepository`; the service and tools must not know where data lives.

## Links
- Used by: [Drum Editor](../drum-editor/index.md), [Metronome](../metronome/index.md), [Agent integration](../agent-integration/index.md), [App shell](../app-shell/index.md).
