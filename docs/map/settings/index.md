---
schema: 1
id: area.settings
kind: area
parent: project
status: active
summary: "Tab switching, the Settings tab (language and agents) and the English / Turkish texts."
read_when:
  - "tabs, ⌘1 / ⌘2 / ⌘3, which view is open"
  - "Settings tab layout"
  - "language, Turkish, translations, new UI text"
owns:
  - "src/views.js"
  - "src/i18n.js"
entrypoints:
  - "src/views.js#Views"
  - "src/views.js#show"
  - "src/i18n.js#I18n"
  - "src/i18n.js#DICT"
  - "src/index.html#settings"
sources: []
relations:
  - to: area.drum-editor
    type: calls
    reason: "Switching to or away from the editor opens or closes it."
    evidence: "src/views.js#show"
  - to: feature.agent-integration.connect-agents
    type: calls
    reason: "Opening the Settings tab refreshes the agents list."
    evidence: "src/views.js#show"
checks:
  - "npm start"
---

# Settings and language

`Views` owns the three tabs (Metronome, Drum Editor, Settings). The Settings tab holds the language choice and the agents list. `I18n` translates every text in the window.

Parent card: [Tikitaka](../index.md)

## Flow and contract
1. `I18n` loads first. It reads `localStorage['tikitaka-lang']` (default `en`, no system-language detection) and fills every `data-i18n`, `data-i18n-title` and `data-i18n-aria` element.
2. Scripts build dynamic text with `I18n.t(key, vars)`. Placeholders look like `{n}`.
3. Choosing a language saves it and switches in place, without a reload: `apply()` refreshes the marked elements and `I18n.onChange` listeners in `app.js`, `editor.js` and `agents.js` re-render generated text. The open tab is also kept in `sessionStorage['tikitaka-view']` so a manual reload returns to it.
4. `Views.show(name)` hides the old view and shows the new one; agent `play_pattern` also goes through it.

## Rules to keep
- Every key exists in both `en` and `tr` (118 keys at 1.2). A missing `tr` key falls back to English; a missing `en` key shows the raw key.
- Main-process and MCP texts stay English. Agent config errors come back as codes (`invalid_json`) and are translated here.
- Tempo names (Allegro…) and groove names are not translated.

## Links
- [Drum Editor](../drum-editor/index.md)
- [Connect agents](../agent-integration/connect-agents.md)
