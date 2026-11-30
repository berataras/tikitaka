---
schema: 1
id: flow.agent-pattern-edit
kind: flow
status: active
summary: "An agent creates or edits a pattern and the open Tikitaka window shows it right away."
participants: ["feature.agent-integration.bridge-and-socket", "feature.agent-integration.mcp-server", "area.patterns", "area.drum-editor"]
sources: ["shared/mcp-server.ts", "main/patterns/ipc.ts", "src/patterns/pattern-store.ts", "src/features/editor/EditorView.tsx"]
---

# Agent creates or edits a pattern

Trigger: the user asks their agent for a drum pattern, e.g. a song's verse, or for a change to an existing one.

1. [Bridge and socket](../agent-integration/bridge-and-socket.md) — the agent's bridge connects to `mcp.sock`, launching Tikitaka if it is closed.
2. [MCP server and tools](../agent-integration/mcp-server.md) — `create_pattern` / `update_pattern` validate the input and call the service.
3. [Patterns](../patterns/index.md) — the service saves `patterns.json` and broadcasts `patterns:changed`; `patternStore` replaces its items and fires `onExternalChange`.
4. [Drum Editor](../drum-editor/index.md) — if open, the editor re-renders the grid and notation; if the open pattern was deleted, it selects the first one. Playing is left to the user.

Result / important failure path: the agent gets a summary with the new `revision`. Invalid patterns come back as a list of errors to fix; a stale `revision` on `update_pattern` is rejected so a user's edit is never overwritten silently.
