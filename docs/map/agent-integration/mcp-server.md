---
schema: 1
id: feature.agent-integration.mcp-server
kind: feature
parent: area.agent-integration
status: active
summary: "MCP server with five pattern tools, a format resource and server instructions."
read_when:
  - "add, rename or change a tool"
  - "agent writes invalid patterns or misreads the format"
owns:
  - "shared/mcp-server.ts"
  - "shared/mcp-server.types.ts"
entrypoints:
  - "shared/mcp-server.ts#createMcpServer"
  - "shared/mcp-server.ts#FORMAT_DOC"
  - "shared/mcp-server.ts#compactPattern"
sources:
  - "docs/agent-integration.md#Decisions"
relations:
  - to: area.patterns
    type: calls
    reason: "list, get, create, update and delete map to pattern service methods with source 'mcp'."
    evidence: "shared/mcp-server.ts#createMcpServer"
checks:
  - "npm run typecheck"
---

# MCP server and tools

Built with `@modelcontextprotocol/sdk` (`McpServer`) and `zod` schemas. A new server instance is created for each socket connection with `{ service, version }`.

Parent card: [Agent integration](index.md)

## Flow and contract
1. Tools: `list_patterns`, `get_pattern`, `create_pattern`, `update_pattern` (requires `revision`), `delete_pattern`.
2. `FORMAT_DOC` is sent as server `instructions` and as the resource `tikitaka://docs/pattern-format`; it is generated from `shared/pattern-core.ts` limits and instruments.
3. Results are JSON text; failures return `isError` with the service's message (e.g. revision conflict, validation list).
4. `get_pattern` drops empty tracks to keep agent context small.

## Rules to keep
- Tools stay at pattern level; never add UI-click style tools.
- Keep `FORMAT_DOC` derived from the shared limits so docs and validation cannot drift.

## Links
- [Patterns](../patterns/index.md)
