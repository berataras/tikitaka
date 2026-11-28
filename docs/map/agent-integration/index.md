---
schema: 1
id: area.agent-integration
kind: area
parent: project
status: active
summary: "Lets AI agents use Tikitaka over MCP: tools, local transport, play/stop and one-click agent setup."
read_when:
  - "MCP, agent, tool, Claude, Codex, Cursor, VS Code, Gemini CLI"
  - "agent cannot connect, Tikitaka is not running"
  - "add or change a tool"
  - "remote MCP / cloud plans"
owns:
  - "main/mcp/"
  - "main/agents/"
  - "main/player.js"
  - "src/agents.js"
entrypoints:
  - "main/mcp/server.js#createMcpServer"
  - "main/mcp/socket-server.js#startMcpSocket"
  - "main/mcp/bridge.js#connectOrLaunch"
  - "main/player.js#createPlayer"
  - "main/agents/clients.js#createClients"
sources:
  - "docs/agent-integration.md"
relations:
  - to: area.patterns
    type: calls
    reason: "Tools read and change patterns only through the pattern service."
    evidence: "main/mcp/server.js#createMcpServer"
  - to: area.drum-editor
    type: calls
    reason: "play_pattern / stop_playback are executed by the editor in the window."
    evidence: "main/player.js#send"
checks:
  - "npm start, then connect an MCP client to node main/mcp/bridge.js"
---

# Agent integration

Gives any MCP agent a small, pattern-level tool set while Tikitaka is open, with no network port. Decisions, the tool list and the manual config live in `docs/agent-integration.md`; this card routes to the code.

Parent card: [Tikitaka](../index.md)

## Child cards
- [MCP server and tools](mcp-server.md) — tool definitions, format instructions, play/stop.
- [Bridge and socket](bridge-and-socket.md) — how an agent process reaches the running app.
- [Connect agents](connect-agents.md) — the Agents window that writes agent configs.

## Flow and contract
Agent starts the bridge → bridge connects to `mcp.sock` (launching the app if needed) → one MCP session per connection in the main process → tools call the pattern service or the player. End to end: [Agent creates and plays a pattern](../flows/agent-pattern-play.md).

## Rules to keep
- Only well-known agents get a Connect button; others use Copy config. Do not grow the list without a reason.
- Remote MCP over HTTP with OAuth is the planned cloud path and should reuse `createMcpServer` with another transport.

## Links
- [Patterns](../patterns/index.md)
- [Drum Editor](../drum-editor/index.md)
