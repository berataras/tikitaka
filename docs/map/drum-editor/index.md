---
schema: 1
id: area.drum-editor
kind: area
parent: project
status: active
summary: "Drum Editor tab: step grid, live notation with cursor and click-to-seek, expandable notation, bar arranger, undo/redo and playback."
read_when:
  - "grid cells, painting notes, sticking row, Add bar"
  - "drum notation rendering, VexFlow, step positions"
  - "playback cursor, click a note to seek, start step"
  - "expand notation, hide pattern sidebar, editor UI preferences"
  - "scroll behaviour while playing"
  - "arrange bars window, add / clear / duplicate bars"
  - "agent play / stop arriving in the window"
owns:
  - "src/editor.js"
  - "src/notation.js"
  - "src/vendor/"
entrypoints:
  - "src/editor.js#PatternEditor"
  - "src/editor.js#renderGrid"
  - "src/editor.js#scheduleNotation"
  - "src/editor.js#moveCursor"
  - "src/editor.js#seek"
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
    reason: "Playback runs the selected pattern as a groove on the shared audio engine, optionally from a start step."
    evidence: "src/editor.js#startPlay"
  - to: area.settings
    type: uses
    reason: "Tab switches and agent play requests go through the view switcher; every label comes from I18n."
    evidence: "src/editor.js#playRemote"
checks:
  - "npm start"
---

# Drum Editor

Edits one pattern at a time on a step grid with notation above it, and plays it through the audio engine. It also answers play / stop commands that agents send.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. `open()` (called by `Views.show('editor')`) selects the active pattern; `select(p)` resets undo and the start step.
2. Pointer down/over paints cells (`apply`), pointer up calls `changed()` → `PatternStore.persist(cur)` and a notation re-render.
3. `DrumNotation.render` returns one `{ x, top, bottom, line }` per global step; `moveCursor` places `#peCursor` from it, `stepAt` maps a click to the nearest step.
4. `seek(step)` stops playback and sets `startStep`; `startPlay()` calls `engine.start({ grooveStep: startStep })`.
5. `PatternStore.onChange` (agent edit) swaps `cur` for the new copy; `playRemote` / `stopRemote` handle `player:command`.

## Rules to keep
- Playback must never scroll `#peScroll` vertically. Only `revealBar` scrolls `#peGridWrap` horizontally, and only while playing or after a seek. `.pe-scroll` keeps `overflow-x: hidden`; notation width is computed from the padded content box.
- UI preferences (`sideHidden`, `cursor`) live in `localStorage['tikitaka-editor-ui']`. Expanded notation (`.pe-main.notation-only`) is not saved and resets when the editor closes.
- Undo / redo store JSON snapshots of `beats`, `spb`, `bars`; any new pattern field that the grid edits must be added to `snap()`.

## Links
- [Patterns](../patterns/index.md)
- [Metronome](../metronome/index.md)
- [Settings and language](../settings/index.md)
- Agent play flow: [Agent creates and plays a pattern](../flows/agent-pattern-play.md)
