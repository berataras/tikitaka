---
schema: 1
id: area.settings
kind: area
parent: project
status: active
summary: "Tab switching, the Settings tab (language and agents) and the English / Turkish texts."
read_when:
  - "tabs, ⌘1–⌘4, which view is open"
  - "Settings tab layout"
  - "language, Turkish, translations, new UI text"
owns:
  - "src/App.tsx"
  - "src/i18n/"
  - "src/features/settings/SettingsView.tsx"
entrypoints:
  - "src/App.tsx#App"
  - "src/i18n/I18nProvider.tsx#I18nProvider"
  - "src/i18n/I18nProvider.tsx#useI18n"
  - "src/i18n/dictionary.ts#DICT"
  - "src/features/settings/SettingsView.tsx#SettingsView"
sources: []
relations:
  - to: area.drum-editor
    type: calls
    reason: "Switching to or away from the editor opens or closes it through its open prop."
    evidence: "src/App.tsx#EditorView"
  - to: feature.agent-integration.connect-agents
    type: calls
    reason: "Opening the Settings tab refreshes the agents list."
    evidence: "src/features/settings/AgentsPanel.tsx#refresh"
checks:
  - "npm run typecheck"
  - "npm start"
---

# Settings and language

`App` owns the four tabs (Metronome, Drum Editor, Settings, and Sign in / Account from the [account card](../account/index.md)) and the offline bar (`SyncBar`). The Settings tab holds the language choice and the agents panel: `AgentsPanel` on desktop, `WebAgentsPanel` (personal tokens and copyable MCP configs for the HTTP server) on the web. `useI18n` translates every text in the window.

Parent card: [tikitaka](../index.md)

## Flow and contract
1. `I18nProvider` reads `localStorage['tikitaka-lang']` (default `en`, no system-language detection) and gives `{ lang, t, setLang }` through context.
2. Components call `t(key, vars)`. Placeholders look like `{n}`. `TKey` is the union of `en` keys, so a wrong key fails the type check; dynamic keys from outside (agent ids, error codes) are checked with `isKey`.
3. Choosing a language saves it and re-renders in place, without a reload, and sets `<html lang>`.
4. The open tab is kept in `sessionStorage['tikitaka-view']` so a reload returns to it. `⌘1`–`⌘4` switch tabs; Space never activates a focused button.

## Rules to keep
- Every key exists in both `en` and `tr`; the `tr` table is typed as `Record<TKey, string>`, so a missing translation is a type error.
- Main-process and MCP texts stay English. Agent config errors come back as codes (`invalid_json`, `unknown_agent`, `EACCES`, otherwise `failed`) and are translated here through `agents.error.<code>`, falling back to `agents.error.failed`; raw main-process messages are only logged.
- Tempo names (Allegro…) and groove names are not translated.

## Links
- [Drum Editor](../drum-editor/index.md)
- [Connect agents](../agent-integration/connect-agents.md)
