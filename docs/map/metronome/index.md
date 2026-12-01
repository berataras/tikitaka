---
schema: 1
id: area.metronome
kind: area
parent: project
status: active
summary: "Metronome tab, practice tools, backing grooves, metronome settings store and the shared Web Audio engine."
read_when:
  - "BPM, beats, accents, subdivisions, tap tempo"
  - "practice timer, tempo trainer, gap trainer"
  - "backing grooves, genres, My Patterns in the metronome"
  - "audio timing, drum samples, synthesized sounds"
  - "click and wood voices, loud sounds, shared/voices.ts"
owns:
  - "src/audio/"
  - "src/features/metronome/"
  - "src/public/sounds/"
  - "scripts/make-drum-sounds.js"
entrypoints:
  - "src/audio/metronome-engine.ts#MetronomeEngine"
  - "src/audio/metronome-engine.ts#engine"
  - "src/features/metronome/metronome-settings.ts#metronomeSettings"
  - "src/features/metronome/MetronomeView.tsx#MetronomeView"
  - "src/features/metronome/BeatPanel.tsx#BeatPanel"
  - "src/features/metronome/BackingGroove.tsx#BackingGroove"
  - "src/features/metronome/grooves.ts#GROOVES"
sources:
  - "README.md#How it works"
relations:
  - to: area.patterns
    type: reads
    reason: "Saved patterns are offered as backing grooves under My Patterns."
    evidence: "src/features/metronome/BackingGroove.tsx#list"
checks:
  - "npm run typecheck"
  - "npm start"
---

# Metronome

The Metronome tab and the single `engine` (`MetronomeEngine`) that every sound in the app goes through, including Drum Editor playback.

Parent card: [tikitaka](../index.md)

## Flow and contract
1. `engine.start(opts)` runs a lookahead scheduler (`opts.grooveStep` lets the Drum Editor start mid-pattern): a timer wakes every 25 ms and schedules steps about 120 ms ahead on the `AudioContext` clock.
2. Each step plays the click and, if a groove is set, the groove's tracks. `setGroove` starts a new groove on the next bar while running; `replaceGroove` swaps it in place (editor edits during playback). Patterns become grooves through `toGroove` in `src/patterns/pattern-groove.ts` (genre `MY_PATTERNS`).
3. Metronome sounds: `click`, `click-loud`, `wood`, `wood-loud` and `drums` (`TSound`; stored values `click`, `wood` and `drums` from older versions still load). Click and wood are not oscillators: `shared/voices.ts` (pure, no DOM / Node / React Native, also used by the phone app) computes each voice once per tone, frequency, level and hold into an `AudioBuffer`, and the engine plays it as a buffer source. The click is a sine at 1200 Hz (accent) / 900 Hz; wood is a band-limited triangle swept from 1.5× to the target pitch in 10 ms through a Q 8 bandpass at 1100 / 800 / 650 Hz (sub), normalised so its peak equals its level. Levels: click accent 1, normal 1, ghost 0.4, sub 0.45; wood 1, 0.7, 0.3, 0.35. `VOICE_TONES.normal` (used by `click` and `wood`) soft-saturates with `tanh(1·x)`, holds the peak 18 ms and decays to −60 dB in 30 ms (click) / 40 ms (wood); `VOICE_TONES.loud` (the `-loud` sounds) uses `tanh(2.5·x)`, a 50 ms hold and 50 / 60 ms decays, which adds odd harmonics in the 2–5 kHz range so it carries on small speakers. The hold is capped at half the click interval so fast subdivisions do not run together. The Drum Editor click and the count-in cue use the normal tone. The output compressor (threshold −3 dB, knee 3, ratio 12, attack 2 ms, release 100 ms) is unchanged: measured in Chrome's `OfflineAudioContext`, a full-level voice of either tone comes out at about −0.5 dBFS peak with about 0.7 dB of gain reduction during the hold and no clipping.
4. Drum hits use samples from `src/public/sounds/tk-<key>.ogg`, loaded with XHR (fetch does not work on `file://`); a missing sample falls back to synthesis.
5. Engine state (BPM, meter, subdivision, sound, groove, position) is private and changed only through its setters (`setBpm`, `setMeter`, `setSubdivision`, `setSound`, `setVolume`, `setGroove`, `replaceGroove`). Beat accents are `TBeatState` 0–3 (accent, normal, ghost, mute; also the `data-s` CSS hook), handled in `src/audio/beat-states.ts`.
6. `onTick`, `onBar`, `isBarMuted`, `onGrooveStep` and `onPatternEnd` are single callback slots. `engine.subscribe` notifies on start / stop; React reads it through `useEngineRunning`.
7. `metronomeSettings` is a `useSyncExternalStore` store for BPM, beats, subdivision, sound, volume, accents, view (Bars / Numbers, chosen under "Beat display" in the right settings panel, where beats / subdivision and sound style / beat display are two rows of side-by-side selects; at 1080px and below the panel leaves the layout and opens as a Base UI `Dialog` bottom sheet from a "Settings" button under Play; the sheet stays mounted while closed (`keepMounted`), metronome shortcuts pause while it is open, and the backing-groove on/off state lives in `MetronomeView` so it survives the switch between panel and sheet), genre and groove index. Every setter also updates the engine and saves `localStorage['tikitaka-settings']`. The Drum Editor calls `setBpm` when a pattern is selected, so the metronome BPM follows the last pattern (kept from the pre-React app).
8. Beat lights and the bar number are drawn in `BeatPanel` from a `requestAnimationFrame` loop that reads the tick queue against `engine.ctx.currentTime`, not from React state.
9. Trainer fields and toggles, the timer and the groove on/off switch are component state and are not saved, as before.

## Rules to keep
- Never schedule sound from `setTimeout` or React state; always against `engine.ctx.currentTime`, or the tempo drifts.
- `BackingGroove` applies the groove only while the Drum Editor is closed; the editor owns the engine groove while it is open, and closing it re-applies the metronome groove.
- `src/public/sounds/` is generated by `scripts/make-drum-sounds.js` (needs `ffmpeg`): trimmed, normalised Opus files, one per instrument key.
- The engine is shared with the Drum Editor; it silences the click there with `metronomeSilent`.

## Links
- [Patterns](../patterns/index.md)
- [Drum Editor](../drum-editor/index.md)
