---
schema: 1
id: area.agent-integration
kind: area
parent: project
status: active
summary: "Lets AI agents edit Tikitaka patterns over MCP: tools, local transport and one-click agent setup."
read_when:
  - "MCP, agent, tool, Claude, Codex, Cursor, VS Code, Gemini CLI"
  - "agent cannot connect, Tikitaka is not running"
  - "add or change a tool"
  - "remote MCP / cloud plans"
owns:
  - "main/mcp/"
  - "main/agents/"
  - "src/features/settings/AgentsPanel.tsx"
entrypoints:
  - "shared/mcp-server.ts#createMcpServer"
  - "main/mcp/socket-server.ts#startMcpSocket"
  - "main/mcp/bridge.ts#connectOrLaunch"
  - "main/agents/clients.ts#createClients"
sources:
  - "docs/agent-integration.md"
relations:
  - to: area.patterns
    type: calls
    reason: "Tools read and change patterns only through the pattern service."
    evidence: "shared/mcp-server.ts#createMcpServer"
checks:
  - "npm run build && npm start, then pipe JSON-RPC into node out/main/mcp/bridge.js"
---

# Agent integration

Gives any MCP agent a small, pattern-level tool set while Tikitaka is open, with no network port. Decisions, the tool list and the manual config live in `docs/agent-integration.md`; this card routes to the code.

Parent card: [Tikitaka](../index.md)

## Child cards
- [MCP server and tools](mcp-server.md) — tool definitions and format instructions.
- [Bridge and socket](bridge-and-socket.md) — how an agent process reaches the running app.
- [Connect agents](connect-agents.md) — the Settings section that writes agent configs.

## Flow and contract
Agent starts the bridge → bridge connects to `mcp.sock` (launching the app if needed) → one MCP session per connection in the main process → tools call the pattern service. End to end: [Agent creates or edits a pattern](../flows/agent-pattern-edit.md).

## Rules to keep
- There are no playback tools; `play_pattern` and `stop_playback` were removed after 1.2. Tools never reach into the window.
- Only well-known agents get a Connect button; others use Copy config. Do not grow the list without a reason.
- Remote MCP over HTTP with OAuth is the planned cloud path and should reuse `createMcpServer` with another transport.

## Links
- [Patterns](../patterns/index.md)
