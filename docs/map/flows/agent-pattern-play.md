---
schema: 1
id: flow.agent-pattern-play
kind: flow
status: active
summary: "An agent creates a pattern and plays it in the open Tikitaka window."
participants: ["feature.agent-integration.bridge-and-socket", "feature.agent-integration.mcp-server", "area.patterns", "area.drum-editor"]
sources: ["main/mcp/server.js", "main/player.js", "src/editor.js"]
---

# Agent creates and plays a pattern

Trigger: the user asks their agent for a drum pattern, e.g. a song's verse.

1. [Bridge and socket](../agent-integration/bridge-and-socket.md) — the agent's bridge connects to `mcp.sock`, launching Tikitaka if it is closed.
2. [MCP server and tools](../agent-integration/mcp-server.md) — `create_pattern` validates the input and calls the service.
3. [Patterns](../patterns/index.md) — the service saves `patterns.json` and broadcasts `patterns:changed`; the renderer store refreshes.
4. [MCP server and tools](../agent-integration/mcp-server.md) — `play_pattern` asks the player to show the window and send `player:command`.
5. [Drum Editor](../drum-editor/index.md) — `playRemote` opens the editor, selects the pattern, starts playback and replies.

Result / important failure path: the agent gets the playing state. Invalid patterns come back as a list of errors to fix; a stale `revision` on `update_pattern` is rejected so a user's edit is never overwritten silently.
