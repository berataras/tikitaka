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
owns:
  - "src/features/editor/"
  - "src/notation/"
entrypoints:
  - "src/features/editor/EditorView.tsx#EditorView"
  - "src/features/editor/StepGrid.tsx#StepGrid"
  - "src/features/editor/Notation.tsx#Notation"
  - "src/features/editor/ArrangeModal.tsx#ArrangeModal"
  - "src/features/editor/usePatternPlayback.ts#usePatternPlayback"
  - "src/features/editor/usePatternHistory.ts#usePatternHistory"
  - "src/features/editor/pattern-edits.ts"
  - "src/notation/drum-notation.ts#renderNotation"
sources: []
relations:
  - to: area.patterns
    type: calls
    reason: "Edits go through patternStore (update while painting, persist to save); agent changes refresh the open editor."
    evidence: "src/features/editor/EditorView.tsx#changed"
  - to: area.metronome
    type: uses
    reason: "Playback runs the selected pattern as a groove on the shared audio engine and sets the metronome BPM on select."
    evidence: "src/features/editor/usePatternPlayback.ts#startPlay"
  - to: area.settings
    type: uses
    reason: "Every label comes from the i18n dictionary."
    evidence: "src/features/editor/EditorView.tsx#useI18n"
checks:
  - "npm run typecheck"
  - "npm start"
---

# Drum Editor

Edits one pattern at a time on a step grid with notation above it, and plays it through the audio engine.

Parent card: [tikitaka](../index.md)

## Parts
- `EditorView` wires everything: current pattern (`patternStore` active item), undo, playback. `useEditorUi` keeps the saved UI preferences and `useEditorShortcuts` the keyboard (Space, ⌘Z / ⇧⌘Z / ⌘Y, Escape).
- `PatternList` (sidebar; at 900px and below it is not in the layout but opens over the editor as a Base UI `Dialog` drawer from the header's show button, closes on select / new / duplicate, Escape or a backdrop click, and its open state is not saved), `EditorHeader` (pattern name, smaller at 900px and below) and `EditorActions` (icon buttons with tooltips: arrange, undo / redo, clear, delete; delete asks in a Base UI `AlertDialog` because it cannot be undone; `EditorView` places them in the header on wide screens and in the transport row on narrow ones), `Transport` (play, tempo, beats and division selects, loop / click (metronome icon) / 3-second count-in / bar loop / tempo ramp, notation / cursor (icon buttons); at 900px and below it is one row of a smaller play button, the `EditorActions` buttons and a settings (gear) button that opens tempo, meter, playback and view in a Base UI `Dialog` bottom sheet (the ramp popover sits above the sheet), whose open state lives in `EditorView` so editor shortcuts pause while it is open). With count-in on, play shows 3, 2, 1 on the play button and ticks once per number (`engine.cue`, a `setTimeout` chain in `usePatternPlayback`) and then starts; pressing play or stop again, seeking or leaving the editor cancels the count.
- Loop range (Songsterr style): the button sets a step range (`IStepRange`, kept with the steps per bar so it resets when beats or division change; session only, cleared on pattern change). `NotationLoop` draws it over the notation from the step positions and bar boxes `renderNotation` returns; clicking a bar picks the whole bar, the ‹ › handles snap to the nearest note boundary while dragged (arrow keys move them one step), steps outside are dimmed in the grid. `toGroove(..., { steps })` slices the range and sets `offset`, which keeps the metronome click on the beat; playback adds the offset back to the playhead.
- Tempo ramp: `RampPopover` (Base UI `Popover`) edits `ramp` in the editor UI preferences; start/target default to 80% / 100% of the pattern tempo. While looping, each wrap to step 0 raises the tempo with `rampBpm` (shared with the metronome tempo trainer); the tempo field is read-only and the pattern's saved BPM is restored on stop.
- `StepGrid` with one memoised `GridBar` per bar; `Notation` (VexFlow, cursor, seek, expand); `ArrangeModal` (a bottom sheet on every width, a Base UI `Dialog` that stays mounted and opens with the `open` prop, so focus is trapped and returns to the Arrange button; cards are a dnd kit sortable grid that works with the pointer and the keyboard (Space, arrows, Escape cancels the drag without closing the window). The ◀ ▶ buttons move a card with a short FLIP animation, skipped under reduced motion; the popup lets arrow keys through with `preventBaseUIHandler` so the keyboard sensor sees them). Each card draws its notation only once it scrolls into view, and bars wider than a card (`firstBarWidth` above 560 px) take a full row and are scaled to fit (`renderNotation` option `fit`).
- `pattern-edits.ts`: pure, immutable pattern changes (beats, division remap, cells, sticking, bar actions, move, add, clear).

## Flow and contract
1. Opening the tab stops the metronome and selects the active pattern (or the first, or a new one). `select(p)` rewinds playback, resets undo and sets the metronome BPM.
2. Pointer down pushes an undo snapshot; pointer down / over paints with `patternStore.update` (no save); pointer up calls `persist` and re-renders the notation. Sticking clicks save at once.
3. Notation renders only when `notationVersion` changes (saves, select, undo, layout changes) or when the notation box changes width (a `ResizeObserver`, so window resizes and hiding the pattern list both redraw it), not on every painted cell. `renderNotation` returns one `{ x, top, bottom, line }` per global step for the cursor and click-to-seek.
4. Playback (`usePatternPlayback`) owns `playing`, the start step and the playhead step. A `requestAnimationFrame` loop reads the groove step queue against the audio clock and sets the playhead; only the two `GridBar`s it touches re-render.
5. An agent edit refreshes the editor through `patternStore.onExternalChange`; if the open pattern was deleted, the first pattern is selected.

## Rules to keep
- Patterns are immutable in the renderer: every edit returns new objects. Undo snapshots keep references to `{ beats, spb, bars }`, so never mutate bars in place.
- Playback must never scroll `.pe-scroll` vertically. Only `StepGrid.revealBar` scrolls the grid horizontally, while playing or after a seek. `.pe-scroll` keeps `overflow-x: hidden`; notation width is computed from the padded content box.
- UI preferences (`sideHidden`, `cursor`, `countIn`, `ramp`) live in `localStorage['tikitaka-editor-ui']`. Expanded notation (`.pe-main.notation-only`) is not saved and resets when the editor closes.

## Links
- [Patterns](../patterns/index.md)
- [Metronome](../metronome/index.md)
- [Settings and language](../settings/index.md)
- Agent edit flow: [Agent creates or edits a pattern](../flows/agent-pattern-edit.md)
