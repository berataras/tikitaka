<p align="center">
  <img src="build/icon.svg" width="88" height="88" alt="" />
</p>

<h1 align="center">tikitaka</h1>

<p align="center"><b>Practise in time. Write your grooves.</b></p>

<p align="center">
  tikitaka is a precise metronome and drum editor for macOS. Every click is scheduled on the audio clock, so the beat holds steady while you play.
</p>

<p align="center">
  <a href="https://github.com/berataras/tikitaka/releases/latest"><b>Download for macOS</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.usetikitaka.com">Open the web app</a>
  &nbsp;·&nbsp;
  <a href="https://usetikitaka.com">Website</a>
</p>

![The tikitaka metronome at 96 BPM with the first beat lit and backing grooves open in the settings panel](docs/screenshot.png)

## A metronome built for practice

Accent any beat, switch between eighths, triplets and sixteenths, and play along with backing grooves in twelve genres. A practice timer, a tempo trainer and a gap trainer keep every session focused.

| **30–300** | **12** | **3** |
| :-- | :-- | :-- |
| BPM, with tap tempo | genres of backing grooves | practice tools |

## Write a groove. Read it as notation.

Paint notes on a step grid with accents and ghost notes, and watch them land on a percussion staff as you go. Loop the bars you are learning, ramp the tempo, and play your patterns back as grooves in the metronome.

![The tikitaka Drum Editor playing a four-bar funk groove, with notation above the step grid](docs/drum-editor.png)

## Let your AI agent write the beat

tikitaka has a built-in MCP server. Connect your agent from Settings in one click on the Mac, or with a personal token from the web app, then ask for a pattern in plain words.

> Write a four-bar funk groove at 96 BPM with a tom fill at the end.

Works with **Claude**, **Codex** and **Gemini CLI**. Other agents can use **Copy config**. Details: [docs/agent-integration.md](docs/agent-integration.md).

<p align="center">
  <img src="docs/agents.png" width="560" alt="An AI agent writes a four-bar funk groove with a tom fill into the tikitaka Drum Editor over MCP" />
</p>

## Where tikitaka runs

- **macOS**: Apple Silicon and Intel. Signed and notarized by Apple.
- **Web**: the same metronome and editor in your browser at [app.usetikitaka.com](https://app.usetikitaka.com). Sign in with Google and your patterns follow you to the Mac app.

## Download

Get the latest version from the **[Releases page](https://github.com/berataras/tikitaka/releases/latest)**:

- **Apple Silicon** (M1/M2/M3/M4…): `tikitaka-<version>-arm64.dmg`
- **Intel**: `tikitaka-<version>-x64.dmg`

Open the DMG and drag **tikitaka** into **Applications**.

## Features

### Metronome

- **Tempo**: 30–300 BPM, slider, −10 / −5 / −1 / +1 / +5 / +10 step buttons, click the BPM number to type a value, tap tempo
- **Tempo marking**: shows the classical name for the current tempo (Largo, Adagio, Allegro, Presto…)
- **Beats**: 1–8 beats per bar; click a beat to cycle it through accent → normal → ghost → mute
- **Subdivision**: quarter notes, eighths, triplets, sixteenths
- **Beat display**: Bars or Numbers, chosen in the settings panel
- **Sound styles**: Click, Click (loud), Wood, Wood (loud), Drums
- **Volume** control
- **Practice Timer**: 1 / 3 / 5 / 10 minutes, stops automatically
- **Backing Groove**: original drum patterns in 12 genres (Rock, Pop, Blues, Jazz, Bossa Nova, Forró, Reggae, Latin, Hip Hop / RnB, Gospel & Tribal, 6/8 Grooves), with previous / next to switch patterns, plus your own patterns from the Drum Editor under **My Patterns**
- **Tempo Trainer**: start BPM, target BPM, step size, and how many bars before each step
- **Gap Trainer**: play N bars, mute N bars, to check your inner time

### Drum Editor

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

### Any window size

- Make the window narrow and nothing piles up: the metronome settings open as a sheet from the bottom, the pattern list opens as a drawer, and the Drum Editor controls fold into one row with a settings sheet.

### Account (optional)

- The **Sign in** tab (⌘4) signs you in with Google in your browser. Your local patterns move to your account on the first sign-in.
- Changes made offline are saved and sent when you are back online.
- Every account gets a username you can change in the **Account** tab, where you can also sign out or delete the account.

### Sounds

- The clicks (Click, Wood and their loud versions) are synthesized once into audio buffers when first played. The loud versions hold the tone longer and add harmonics so they carry on small speakers.
- The drums are synthesized by default. If you put your own recorded samples in `src/public/sounds/`, the app plays them instead: one Opus file per drum, named `tk-kick.ogg`, `tk-snare.ogg`, `tk-cross.ogg`, `tk-tom1.ogg`, `tk-tom2.ogg`, `tk-tom3.ogg`, `tk-hihat.ogg`, `tk-openhat.ogg`, `tk-pedal.ogg`, `tk-crash.ogg`, `tk-ride.ogg`. Any drum without a file falls back to the synthesized sound. Ghost / normal / accent are gain levels of the same file.
- `scripts/make-drum-sounds.js` builds these files from a folder of `<key>.mp3` / `<key>.wav` files (e.g. `kick.wav`, `hihat.mp3`): it trims leading silence, adds a short fade-out, peak-normalizes to -6 dBFS and encodes to Opus. It needs `ffmpeg`.

  ```bash
  node scripts/make-drum-sounds.js "/path/to/your/samples"
  ```

### Keyboard shortcuts

- **Tabs**: ⌘1 Metronome, ⌘2 Drum Editor, ⌘3 Settings, ⌘4 Sign in / Account
- **Metronome**: Space start / stop, ← / → ±1 BPM, ↑ / ↓ ±5 BPM, T tap tempo, E Drum Editor
- **Drum Editor**: Space play / stop, ⌘Z / ⇧⌘Z undo / redo, Esc close a window or leave expanded notation

Settings and patterns are saved automatically.

### Language

tikitaka opens in English. Pick **Türkçe** under **Settings → Language** to switch the interface to Turkish.

### AI agents

Open the **Settings** tab and press **Connect** next to your agent: Claude, Codex or Gemini CLI. For other agents press **Copy config** and paste it into their MCP settings.
tikitaka must be open while the agent uses it. In the web app, create a personal token under **Settings → Agents** instead.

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
main/agents/     "Connect agents" config writers (Claude, Codex, Gemini CLI)
shared/          Pattern rules, validation and IPC types used by both the main process and the UI
src/             React + TypeScript interface, built with Vite
  App.tsx        Tabs (Metronome, Drum Editor, Settings, Account)
  audio/         Audio engine: lookahead scheduler, synthesized clicks, drum sample playback
  notation/      Drum notation rendering (VexFlow)
  patterns/      Pattern store in the window, backed by the main-process service
  i18n/          English / Turkish texts
  features/      metronome/, editor/, settings/ and account/ screens
  public/sounds/ Drum samples (see Sounds)
  fonts/         Archivo font files
scripts/         make-drum-sounds.js: builds src/public/sounds/ from a folder of <key>.mp3 / .wav files
build/           App icon (SVG source, PNG, ICNS)
docs/            Screenshots, agent integration notes, project map (docs/map/index.md)
AGENTS.md        Working instructions for AI coding agents
```

## License

tikitaka is free to download and use for anything, including lessons, rehearsals and other paid work. The source is available under the [PolyForm Shield License 1.0.0](LICENSE.md): you may read, change and share it, but you may not use it to build or sell a product that competes with tikitaka. Third-party components keep their own licenses (see Credits).

## Credits

The [Archivo](https://github.com/Omnibus-Type/Archivo) font is used under the SIL Open Font License; see `src/public/licenses/ARCHIVO-LICENSE`.
Drum notation is drawn with [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT License); see `src/public/licenses/VEXFLOW-LICENSE`.
The bar arranger uses [Base UI](https://base-ui.com) (dialog) and [dnd kit](https://dndkit.com) (drag and drop), and class names are built with [clsx](https://github.com/lukeed/clsx), all MIT License; see `BASE-UI-LICENSE`, `DND-KIT-LICENSE` and `CLSX-LICENSE` in `src/public/licenses/`.
Icons come from [Lucide](https://lucide.dev) (ISC License); see `src/public/licenses/LUCIDE-LICENSE`.
