# Agent integration (MCP)

Status: steps 1–3 built on `feature/mcp-integration`. Pushed only after it works end to end.

## Goal

Anyone can drive Tikitaka from their own AI agent (Claude, Codex, Gemini CLI…), e.g.
"write the verse drum pattern of song X" or "make my rock pattern a half-time feel".
The agent writes the pattern from its own knowledge; Tikitaka only provides the tools.

## Decisions

1. **Protocol: MCP.** One standard that every major agent supports.
2. **The app must be open.** Working while Tikitaka is closed is not a requirement.
   If the app is closed, the bridge launches the installed app and waits for it (up to 15 s).
   When it cannot (e.g. running from source), it exits with "Tikitaka is not running".
3. **Transport: stdio bridge + Unix socket, no network port.**
   - The agent starts the bridge `app.asar/main/mcp/bridge.js` (source `main/mcp/bridge.ts`) with the app's own binary in Node mode
     (`ELECTRON_RUN_AS_NODE=1`), so no window or Dock icon appears for it. The bridge has no
     dependencies and only pipes stdin / stdout to the socket.
   - The socket is `~/Library/Application Support/Tikitaka/mcp.sock` (mode 0600).
     `TIKITAKA_SOCKET` overrides the path for both sides (used for isolated testing).
   - The MCP server itself runs in the app's main process (`main/mcp/socket-server.ts`):
     one MCP session per socket connection.
   - No localhost HTTP server, so no auth token or Origin checks are needed.
   - The app holds a single-instance lock so only one copy serves the socket.
4. **Layering (cloud ready).**
   ```
   MCP tools ──> PatternService ──> PatternRepository (interface)
                                     ├─ LocalRepository  (now)
                                     └─ CloudRepository  (later)
   ```
   - Tool definitions live in their own module and only call `PatternService`.
     They never know where data is stored.
   - Validation and pattern rules (beats 1–16, spb 2, 3, 4 or 6, track lengths, characters)
     live in one shared module used by both the UI and the tools.
   - The renderer stops touching `localStorage` directly; patterns go through the service.
     Existing patterns in `localStorage` are migrated on first launch.
   - Done: `shared/pattern-core.ts` (shared rules), `main/patterns/` (`local-repository.ts`,
     `pattern-service.ts`, `ipc.ts`). Patterns live in `<userData>/patterns.json`; the old
     `localStorage` key is kept as a backup. The selected pattern stays in `localStorage`
     (UI state only).
5. **Tools work on patterns, not on the UI.** No "click a cell" tools.
   - `list_patterns`, `get_pattern`
   - `create_pattern({ name, bpm, beats, spb, bars })`
   - `update_pattern`, `delete_pattern`
   - `update_pattern` requires the `revision` the agent last read.
   - Tools live in `shared/mcp-server.ts`.
   - No playback tools. `play_pattern` and `stop_playback` existed until 1.2 and were removed:
     people start and stop playback themselves, so the tools only added a renderer round trip.
   - Changes made by an agent are broadcast to the renderer, which refreshes the open editor.
   - A resource documents the pattern format (`.` empty, `x` normal, `X` accent, `g` ghost;
     sticking `.`, `R`, `L`) so the agent can write it directly.
   - Validation errors are specific (e.g. "bar 3, snare: expected 16 steps, got 12")
     so the agent can fix its own mistakes.
   - A `revision` field on each pattern prevents silent overwrites when the UI and an agent
     edit at the same time.
6. **One-click setup: Agents section of the Settings tab.** (Before 1.2 it was a separate **Agents** button.)
   - Supported: Claude, Codex, Gemini CLI. Only well-known agents; everything else uses the
     **Copy config** button (generic `mcpServers` JSON). Cursor and VS Code were dropped in 1.5.0
     (decision 2026-11-30: Tikitaka users do not use them); entries written earlier stay in their files.
   - **Claude is one entry.** The UI never splits Claude Desktop and Claude Code. Connect writes
     to whichever of the two configs is installed, Disconnect removes it from both, and the status
     is "not connected" while any installed one is missing the entry.
   - Adds or removes only the `tikitaka` entry in each agent's user config:

     | Agent | File | Shape |
     |---|---|---|
     | Claude (desktop app) | `~/Library/Application Support/Claude/claude_desktop_config.json` | `mcpServers.tikitaka` |
     | Claude (Claude Code) | `~/.claude.json` | `mcpServers.tikitaka` |
     | Codex | `~/.codex/config.toml` | `[mcp_servers.tikitaka]` + `[mcp_servers.tikitaka.env]` |
     | Gemini CLI | `~/.gemini/settings.json` | `mcpServers.tikitaka` |

   - Config files are edited directly (no agent CLIs), because the CLIs are often not installed.
     A `.tikitaka-backup` copy is written first, the file mode is kept, and the write is atomic.
     JSON with comments is not rewritten; the user is told to use Copy config instead.
     Codex TOML is edited as text: only the `mcp_servers.tikitaka` tables are replaced, the rest
     of the file stays byte for byte.
   - Status per agent: connected, points to an old Tikitaka location (app moved → Reconnect),
     not connected, not found on this Mac (sorted last).
   - Code: `main/agents/clients.ts` (readers / writers), `main/agents/ipc.ts`, `src/features/settings/AgentsPanel.tsx`.
   - User-facing texts (status, per-agent hints, errors) are translated in the renderer (`src/i18n/dictionary.ts`); the main process returns status values and error codes such as `invalid_json`.
   - `TIKITAKA_AGENT_HOME` replaces the home folder for all agent config paths (testing only).
7. **Remote MCP (done).** The private server (`tikitaka-pro`) serves the same tool module
   (`shared/mcp-server.ts`) over stateless Streamable HTTP at `https://app.usetikitaka.com/api/mcp`.
   Agents authenticate with a personal Bearer token created in the web app (Settings → Agents);
   only its hash is stored. OAuth is not supported yet, so the web app's guide for Claude shows the
   `claude mcp add --transport http …` command (Claude Code); the Claude desktop app needs OAuth
   for custom connectors and is not offered on the web yet. The local bridge stays for
   desktop use; when the desktop app is signed in, local agents write to the account too.

## Known limits of the pattern format

- No per-bar time signature or tempo changes.
- No song sections (verse / chorus); a song is written as separate patterns for now.

## Manual connection (what the "Connect agents" screen writes)

```json
{
  "mcpServers": {
    "tikitaka": {
      "command": "/Applications/Tikitaka.app/Contents/MacOS/Tikitaka",
      "args": ["/Applications/Tikitaka.app/Contents/Resources/app.asar/main/mcp/bridge.js"],
      "env": { "ELECTRON_RUN_AS_NODE": "1" }
    }
  }
}
```

From source: `"command": "node", "args": ["<repo>/out/main/mcp/bridge.js"]` while `npm start` is running
(the bridge is compiled from `main/mcp/bridge.ts`; the packaged path stays `app.asar/main/mcp/bridge.js`).

## Plan

1. Done: extract `PatternService` + `LocalRepository`, move storage out of the renderer, migrate `localStorage`.
2. Done: tool module + `Tikitaka --mcp` stdio bridge + Unix socket in the main process (play / stop removed after 1.2).
3. Done: "Connect agents" screen (Claude Desktop, Claude Code first).
4. Done: account backend, account repository and remote MCP with personal tokens.
5. Later: OAuth for remote MCP, so agents can connect with only the URL.
