---
schema: 1
id: feature.agent-integration.connect-agents
kind: feature
parent: area.agent-integration
status: active
summary: "Agents section of the Settings tab that adds or removes the tikitaka MCP entry in each agent's user config."
read_when:
  - "Settings tab agents list, Connect / Disconnect / Reconnect"
  - "add support for another agent"
  - "config file paths or formats of Claude, Codex, Gemini CLI"
  - "Copy config"
owns:
  - "main/agents/"
  - "src/features/settings/AgentsPanel.tsx"
entrypoints:
  - "main/agents/clients.ts#createClients"
  - "main/agents/clients.ts#jsonClient"
  - "main/agents/clients.ts#tomlClient"
  - "main/agents/ipc.ts#currentEntry"
  - "src/features/settings/AgentsPanel.tsx#AgentsPanel"
  - "src/features/settings/AgentsPanel.tsx#refresh"
sources:
  - "docs/agent-integration.md#Decisions"
relations:
  - to: feature.agent-integration.bridge-and-socket
    type: uses
    reason: "The entry written into each config starts the packaged bridge with ELECTRON_RUN_AS_NODE."
    evidence: "main/agents/ipc.ts#currentEntry"
checks: []
---

# Connect agents

The Agents section of the **Settings** tab lists three agents (Claude, Codex, Gemini CLI) with their status and a Connect, Disconnect or Reconnect button, plus **Copy config** for any other MCP client. Status texts, per-agent hints and error messages are translated in `AgentsPanel` through `useI18n`; the list from IPC is validated with `toAgent` before use.

Parent card: [Agent integration](index.md)

## Flow and contract
1. `agents:list` asks each client for its status: connected, outdated (entry points to another tikitaka path), not connected, not installed.
2. Connect writes `currentEntry()` (this binary + bridge path + `ELECTRON_RUN_AS_NODE`; packaged: `app.asar/main/mcp/bridge.js`, from source: `out/main/mcp/bridge.js`) under the `tikitaka` key; Disconnect removes only that key.
3. JSON clients use `mcpServers`; Codex edits only the `[mcp_servers.tikitaka]` tables in `config.toml`.
4. Claude is a `groupClient` over two JSON clients (the Claude app's `claude_desktop_config.json` and Claude Code's `~/.claude.json`): Connect writes every installed one, Disconnect clears both, status is the weakest of the installed ones. The UI shows it only as "Claude".
5. The file table with exact paths is in `docs/agent-integration.md`.

## Rules to keep
- Edit config files directly; agent CLIs are often missing. Back up to `.tikitaka-backup`, keep the file mode, write atomically.
- Refuse to rewrite JSON that does not parse (comments); point the user to Copy config.
- `TIKITAKA_AGENT_HOME` replaces the home folder for every path; use it for tests so real agent configs are never touched.

## Links
- [Bridge and socket](bridge-and-socket.md)
