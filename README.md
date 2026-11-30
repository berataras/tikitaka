# Tikitaka

Tikitaka is a clean, precise desktop metronome and drum editor for macOS, built with Electron and the Web Audio API. It has two tabs: **Metronome** and **Drum Editor**. Every sound is scheduled ahead on the audio clock, so the beat stays rock-solid even when the interface is busy. On top of the basic click it gives you per-beat accents, subdivisions, genre backing grooves and a set of practice tools: a practice timer, a tempo trainer and a gap trainer. The Drum Editor lets you write your own grooves and fills on a step grid with live drum notation, and your patterns can be played back as backing grooves in the Metronome.

![Tikitaka screenshot](docs/screenshot.png)

## Download

Get the latest version from the **[Releases page](https://github.com/berataras/tikitaka/releases/latest)**:

- **Apple Silicon** (M1/M2/M3/M4…): `Tikitaka-<version>-arm64.dmg`
- **Intel**: `Tikitaka-<version>-x64.dmg`

Open the DMG and drag **Tikitaka** into **Applications**.

## Features

### Metronome

- **Tempo**: 30–300 BPM, slider, −10 / −5 / −1 / +1 / +5 / +10 step buttons, click the BPM number to type a value, tap tempo
- **Tempo marking**: shows the classical name for the current tempo (Largo, Adagio, Allegro, Presto…)
- **Beats**: 1–8 beats per bar; click a beat to cycle it through accent → normal → ghost → mute
- **Subdivision**: quarter notes, eighths, triplets, sixteenths
- **Views**: Bars or Numbers
- **Sound styles**: Classic Click, Woodblock, Drum Kit
- **Volume** control
- **Practice Timer**: 1 / 3 / 5 / 10 minutes, stops automatically
- **Backing Groove**: original drum patterns in 12 genres (Rock, Pop, Blues, Jazz, Bossa Nova, Forró, Reggae, Latin, Hip Hop / RnB, Gospel & Tribal, 6/8 Grooves), with previous / next to switch patterns, plus your own patterns from the Drum Editor under **My Patterns**
- **Tempo Trainer**: start BPM, target BPM, step size, and how many bars before each step
- **Gap Trainer**: play N bars, mute N bars, to check your inner time

### Drum Editor

![Drum Editor](docs/drum-editor.png)

- **Step grid** with 11 drums (crash, ride, hi-hat, open hi-hat, high / mid / floor tom, snare, cross stick, kick, hi-hat pedal) and a sticking row (R / L)
- Click to add a note, Shift-click for an accent, Option-click for a ghost note, drag to paint
- 1–16 beats per bar; 8th, triplet, 16th or sextuplet division; add, duplicate, clear and delete bars
- **Notation** above the grid: percussion staff with hands and feet as two voices, accents, ghost notes, open hi-hat, sticking and triplets. Played notes light up, and an optional **Cursor** line shows exactly where playback is
- Click any note in the notation to stop and set the start point; Play continues from there
- **Expand** the notation (icon at its top right, Esc to go back) to hide the grid and read the whole pattern
- Hide the pattern sidebar with the panel icon for more room; scrolling stays where you put it while playing
- **Arrange bars** window: every bar shown as notation; drag to reorder, move earlier / later, duplicate or delete
- Play once or loop, optional metronome click, optional 3-second count-in (with a click per number) before playback starts, live playhead, undo / redo
- **Loop range**: loop just the part you are practising. Click a bar in the notation, then drag the handles note by note to widen or narrow the range
- **Tempo ramp**: while looping, the tempo rises step by step from a start tempo to a target tempo without changing the saved tempo
- **Pattern library**: create, duplicate, rename and delete patterns; saved patterns also appear under **My Patterns** in Backing Groove

### Sounds

- The clicks (Classic Click, Woodblock) are synthesized in real time.
- The drums are synthesized by default. If you put your own recorded samples in `src/public/sounds/`, the app plays them instead: one Opus file per drum, named `tk-kick.ogg`, `tk-snare.ogg`, `tk-cross.ogg`, `tk-tom1.ogg`, `tk-tom2.ogg`, `tk-tom3.ogg`, `tk-hihat.ogg`, `tk-openhat.ogg`, `tk-pedal.ogg`, `tk-crash.ogg`, `tk-ride.ogg`. Any drum without a file falls back to the synthesized sound. Ghost / normal / accent are gain levels of the same file.
- `scripts/make-drum-sounds.js` builds these files from a folder of `<key>.mp3` / `<key>.wav` files (e.g. `kick.wav`, `hihat.mp3`): it trims leading silence, adds a short fade-out, peak-normalizes to -6 dBFS and encodes to Opus. It needs `ffmpeg`.

  ```bash
  node scripts/make-drum-sounds.js "/path/to/your/samples"
  ```

### Keyboard shortcuts

- **Tabs**: ⌘1 Metronome, ⌘2 Drum Editor, ⌘3 Settings
- **Metronome**: Space start / stop, ← / → ±1 BPM, ↑ / ↓ ±5 BPM, T tap tempo, E Drum Editor
- **Drum Editor**: Space play / stop, ⌘Z / ⇧⌘Z undo / redo, Esc close a window or leave expanded notation

Settings and patterns are saved automatically.

### Language

Tikitaka opens in English. Pick **Türkçe** under **Settings → Language** to switch the interface to Turkish.

### Use Tikitaka from your AI agent

Tikitaka includes an MCP server, so an AI agent can create and edit your drum patterns, e.g.
*"Write the verse drum pattern of my favourite song in Tikitaka."*

Open the **Settings** tab and press **Connect** next to your agent: Claude Desktop, Claude Code, Codex,
Cursor, VS Code or Gemini CLI. For other agents press **Copy config** and paste it into their MCP settings.
Tikitaka must be open while the agent uses it. Details: [docs/agent-integration.md](docs/agent-integration.md).

## How it works

`src/audio/metronome-engine.ts` uses a Web Audio "lookahead" scheduler: a timer wakes up regularly and schedules upcoming
clicks against the `AudioContext` clock roughly 120 ms in advance. Sounds are played at exact sample-accurate
times instead of whenever a JavaScript timer happens to fire, so the tempo does not drift.

## Run on macOS

Requires Node.js 20.19+ (`brew install node`).

```bash
git clone https://github.com/berataras/tikitaka.git
cd tikitaka
npm install
npm start
```

`npm start` builds the app and opens it. `npm run dev` opens it with hot reload, and `npm run typecheck` checks the TypeScript.

## Build a .dmg

```bash
npm run dist
```

The output goes to `dist/` (Apple Silicon and Intel). Official releases are signed with a Developer ID and notarized
(`APPLE_KEYCHAIN_PROFILE=<notarytool profile> npm run dist`); a local build without a Developer ID certificate is not,
so on first launch right-click the app in Finder and choose **Open**.

## Project structure

```
main/            Electron main process in TypeScript (window, single instance, preload)
main/patterns/   Pattern service and storage (patterns.json)
main/mcp/        MCP server, Unix socket and the stdio bridge agents start
main/agents/     "Connect agents" config writers (Claude, Codex, Cursor, VS Code, Gemini CLI)
shared/          Pattern rules, validation and IPC types used by both the main process and the UI
src/             React + TypeScript interface, built with Vite
  App.tsx        Tabs (Metronome, Drum Editor, Settings)
  audio/         Audio engine: lookahead scheduler, synthesized clicks, drum sample playback
  notation/      Drum notation rendering (VexFlow)
  patterns/      Pattern store in the window, backed by the main-process service
  i18n/          English / Turkish texts
  features/      metronome/, editor/ and settings/ screens
  public/sounds/ Drum samples (see Sounds)
  fonts/         Archivo font files
scripts/         make-drum-sounds.js: builds src/public/sounds/ from a folder of <key>.mp3 / .wav files
build/           App icon (SVG source, PNG, ICNS)
docs/            Screenshots, agent integration notes, project map (docs/map/index.md)
AGENTS.md        Working instructions for AI coding agents
```

## License

Tikitaka is free to download and use for anything, including lessons, rehearsals and other paid work. The source is available under the [PolyForm Shield License 1.0.0](LICENSE.md): you may read, change and share it, but you may not use it to build or sell a product that competes with Tikitaka. Third-party components keep their own licenses (see Credits).

## Credits

The [Archivo](https://github.com/Omnibus-Type/Archivo) font is used under the SIL Open Font License; see `src/public/licenses/ARCHIVO-LICENSE`.
Drum notation is drawn with [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT License); see `src/public/licenses/VEXFLOW-LICENSE`.
The bar arranger uses [Base UI](https://base-ui.com) (dialog) and [dnd kit](https://dndkit.com) (drag and drop), and class names are built with [clsx](https://github.com/lukeed/clsx), all MIT License; see `BASE-UI-LICENSE`, `DND-KIT-LICENSE` and `CLSX-LICENSE` in `src/public/licenses/`.
Icons come from [Lucide](https://lucide.dev) (ISC License); see `src/public/licenses/LUCIDE-LICENSE`.
