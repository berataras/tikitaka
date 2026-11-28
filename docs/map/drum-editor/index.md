---
schema: 1
id: area.drum-editor
kind: area
parent: project
status: active
summary: "Drum Editor tab: step grid, live notation, bar arranger, undo/redo and pattern playback."
read_when:
  - "grid cells, painting notes, sticking row"
  - "drum notation rendering, VexFlow"
  - "arrange bars window, add / clear / duplicate bars"
  - "editor playback, playhead, scroll behaviour"
  - "agent play / stop arriving in the window"
owns:
  - "src/editor.js"
  - "src/notation.js"
  - "src/vendor/"
entrypoints:
  - "src/editor.js#PatternEditor"
  - "src/editor.js#renderGrid"
  - "src/editor.js#scheduleNotation"
  - "src/editor.js#startPlay"
  - "src/editor.js#playRemote"
  - "src/notation.js#DrumNotation"
sources: []
relations:
  - to: area.patterns
    type: calls
    reason: "Every edit is saved through the renderer pattern store; agent changes refresh the open editor."
    evidence: "src/editor.js#changed"
  - to: area.metronome
    type: uses
    reason: "Playback runs the selected pattern as a groove on the shared audio engine."
    evidence: "src/editor.js#startPlay"
checks:
  - "npm start"
---

# Drum Editor

Edits one pattern at a time on a step grid with notation above it, and plays it through the audio engine. It also answers play / stop commands that agents send.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. `open()` selects the active pattern; `select(p)` resets undo and renders list, controls and grid.
2. Pointer down/over paints cells (`apply`), pointer up calls `changed()` → `PatternStore.persist(cur)` and a notation re-render.
3. `startPlay()` sets `engine.groove` from `PatternStore.toGroove(cur)` and draws the playhead from `onGrooveStep`.
4. `PatternStore.onChange` (agent edit) swaps `cur` for the new copy and re-renders without stopping playback.
5. `playRemote` / `stopRemote` handle `player:command` from the main process.

## Rules to keep
- Notation re-render must keep the scroll position: `scheduleNotation` pins the notation height and restores `#peScroll.scrollTop` (fix shipped in 1.0.0).
- Undo / redo store JSON snapshots of `beats`, `spb`, `bars`; any new pattern field that the grid edits must be added to `snap()`.
- `cur` is the store's own object; after an agent change it is replaced, so do not keep references to an old `cur` across `onChange`.

## Links
- [Patterns](../patterns/index.md)
- [Metronome](../metronome/index.md)
- Agent play flow: [Agent creates and plays a pattern](../flows/agent-pattern-play.md)
