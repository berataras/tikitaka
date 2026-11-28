---
schema: 1
id: feature.agent-integration.mcp-server
kind: feature
parent: area.agent-integration
status: active
summary: "MCP server with seven pattern tools, a format resource and server instructions."
read_when:
  - "add, rename or change a tool"
  - "agent writes invalid patterns or misreads the format"
  - "play_pattern / stop_playback behaviour"
owns:
  - "main/mcp/server.js"
  - "main/player.js"
entrypoints:
  - "main/mcp/server.js#createMcpServer"
  - "main/mcp/server.js#FORMAT_DOC"
  - "main/mcp/server.js#compactPattern"
  - "main/player.js#createPlayer"
sources:
  - "docs/agent-integration.md#Decisions"
relations:
  - to: area.patterns
    type: calls
    reason: "list, get, create, update and delete map to pattern service methods with source 'mcp'."
    evidence: "main/mcp/server.js#createMcpServer"
  - to: area.drum-editor
    type: calls
    reason: "The player sends play/stop to the window and waits for the editor's reply."
    evidence: "main/player.js#send"
checks: []
---

# MCP server and tools

Built with `@modelcontextprotocol/sdk` (`McpServer`) and `zod` schemas. A new server instance is created for each socket connection.

Parent card: [Agent integration](index.md)

## Flow and contract
1. Tools: `list_patterns`, `get_pattern`, `create_pattern`, `update_pattern` (requires `revision`), `delete_pattern`, `play_pattern`, `stop_playback`.
2. `FORMAT_DOC` is sent as server `instructions` and as the resource `tikitaka://docs/pattern-format`; it is generated from `PatternCore` limits and instruments.
3. Results are JSON text; failures return `isError` with the service's message (e.g. revision conflict, validation list).
4. `get_pattern` drops empty tracks to keep agent context small.
5. Play/stop: `player.send` → `player:command` IPC with a request id → editor reply on `player:result`, 8 s timeout; the window is shown or recreated first.

## Rules to keep
- Tools stay at pattern level; never add UI-click style tools.
- Keep `FORMAT_DOC` derived from `PatternCore` so docs and validation cannot drift.

## Links
- [Patterns](../patterns/index.md)
- [Drum Editor](../drum-editor/index.md)
