---
schema: 1
id: feature.agent-integration.bridge-and-socket
kind: feature
parent: area.agent-integration
status: active
summary: "Dependency-free stdio bridge that agents start, and the Unix socket server inside the app."
read_when:
  - "agent says tikitaka is not running or did not start in time"
  - "socket path, permissions, stale mcp.sock"
  - "ELECTRON_RUN_AS_NODE, asar, packaged bridge path"
owns:
  - "main/mcp/bridge.ts"
  - "main/mcp/socket-server.ts"
  - "main/mcp/socket-path.ts"
entrypoints:
  - "main/mcp/bridge.ts#connectOrLaunch"
  - "main/mcp/bridge.ts#appBundle"
  - "main/mcp/socket-server.ts#startMcpSocket"
  - "main/mcp/socket-path.ts#socketPath"
sources:
  - "docs/agent-integration.md#Manual connection (what the \"Connect agents\" screen writes)"
relations:
  - to: feature.agent-integration.mcp-server
    type: calls
    reason: "Each accepted socket connection gets its own MCP server over a stdio transport on the socket."
    evidence: "main/mcp/socket-server.ts#startMcpSocket"
checks:
  - "echo '{}' | node out/main/mcp/bridge.js  (prints 'tikitaka is not running' when the app is closed)"
---

# Bridge and socket

Agents run the app's own binary in Node mode (`ELECTRON_RUN_AS_NODE=1`) with `app.asar/main/mcp/bridge.js` (compiled from `main/mcp/bridge.ts`; electron-builder maps `out/` to the asar root so this path did not change with the TypeScript move), so no window or Dock icon appears. The bridge only pipes stdin/stdout to `~/Library/Application Support/tikitaka/mcp.sock`.

Parent card: [Agent integration](index.md)

## Flow and contract
1. Bridge connects to the socket; on failure it runs `open tikitaka.app` and retries every 300 ms for up to 15 s.
2. Only a bundle named `tikitaka.app` is launched (a dev run under `Electron.app` exits with an error instead).
3. The app removes a stale socket file at startup, listens, sets mode `0600`, and removes the file on `will-quit`.
4. `TIKITAKA_SOCKET` overrides the path for both sides (isolated testing).

## Rules to keep
- When launching the app, drop `ELECTRON_RUN_AS_NODE` from the environment: macOS `open` passes it on and the app would start in Node mode and quit (bug fixed in 1.1.1).
- The bridge must stay dependency-free; it may import only Node built-ins and `./socket-path`, because it runs in Node mode from inside `app.asar`.
- Keep the packaged bridge path `app.asar/main/mcp/bridge.js`; existing agent configs point there.
- macOS socket paths are limited to about 104 characters; use a short or relative `TIKITAKA_SOCKET` in tests.

## Links
- [MCP server and tools](mcp-server.md)
