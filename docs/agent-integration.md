# Agent integration (MCP)

Status: decided, in development on `feature/mcp-integration`. Pushed only after it works end to end.

## Goal

Anyone can drive Tikitaka from their own AI agent (Claude, Codex, Cursor, VS Code…), e.g.
"write the verse drum pattern of song X" or "play my rock pattern at 120 BPM".
The agent writes the pattern from its own knowledge; Tikitaka only provides the tools.

## Decisions

1. **Protocol: MCP.** One standard that every major agent supports.
2. **The app must be open.** Working while Tikitaka is closed is not a requirement.
   If the app is closed, the MCP server answers with a clear "Tikitaka is not running" error
   (it may also launch the app).
3. **Transport: stdio bridge + Unix socket, no network port.**
   - The agent starts `Tikitaka --mcp` (stdio MCP server shipped inside the app bundle).
   - The bridge forwards each request over a Unix socket in
     `~/Library/Application Support/Tikitaka/` to the running app's main process.
   - No localhost HTTP server, so no auth token or Origin checks are needed.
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
   - Done: `src/pattern-core.js` (shared rules), `main/patterns/` (`local-repository.js`,
     `pattern-service.js`, `ipc.js`). Patterns live in `<userData>/patterns.json`; the old
     `localStorage` key is kept as a backup. The selected pattern stays in `localStorage`
     (UI state only).
5. **Tools work on patterns, not on the UI.** No "click a cell" tools.
   - `list_patterns`, `get_pattern`
   - `create_pattern({ name, bpm, beats, spb, bars })`
   - `update_pattern`, `delete_pattern`
   - `play_pattern({ id, bpm?, loop? })`, `stop`
   - A resource documents the pattern format (`.` empty, `x` normal, `X` accent, `g` ghost;
     sticking `.`, `R`, `L`) so the agent can write it directly.
   - Validation errors are specific (e.g. "bar 3, snare: expected 16 steps, got 12")
     so the agent can fix its own mistakes.
   - A `revision` field on each pattern prevents silent overwrites when the UI and an agent
     edit at the same time.
6. **One-click setup: "Connect agents" screen in the app.**
   - Detects installed agents and adds only the `tikitaka` entry to their config:
     Claude Desktop (`claude_desktop_config.json`, or a `.mcpb` package),
     Claude Code (`claude mcp add`), Cursor / VS Code (`mcp.json`), Codex (`~/.codex/config.toml`).
   - Backs up the config file before writing; never changes other entries; can also remove the entry.
   - First version: Claude Desktop and Claude Code.
7. **Later, with a cloud backend: remote MCP.** A hosted MCP endpoint with OAuth next to the
   backend, reusing the same tool module with a different transport. Users then only add a URL,
   and patterns follow the account across devices. The local bridge stays for live actions
   such as play / stop.

## Known limits of the pattern format

- No per-bar time signature or tempo changes.
- No song sections (verse / chorus); a song is written as separate patterns for now.

## Plan

1. Extract `PatternService` + `LocalRepository`, move storage out of the renderer, migrate `localStorage`.
2. Tool module + `Tikitaka --mcp` stdio bridge + Unix socket in the main process, including play / stop.
3. "Connect agents" screen (Claude Desktop, Claude Code first).
4. Later: backend, `CloudRepository`, remote MCP.
