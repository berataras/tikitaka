# Tikitaka

Tikitaka is a clean, precise desktop metronome for macOS, built with Electron and the Web Audio API. Every sound is synthesized in real time and scheduled ahead on the audio clock, so the beat stays rock-solid even when the interface is busy. On top of the basic click it gives you per-beat accents, subdivisions, genre backing grooves and a set of practice tools: a practice timer, a tempo trainer and a gap trainer.

![Tikitaka screenshot](docs/screenshot.png)

## Download

Get the latest version from the **[Releases page](https://github.com/berataras/tikitaka/releases/latest)**:

- **Apple Silicon** (M1/M2/M3/M4…): `Tikitaka-<version>-arm64.dmg`
- **Intel**: `Tikitaka-<version>-x64.dmg`

Open the DMG and drag **Tikitaka** into **Applications**.

> **First launch:** the app is not signed with an Apple Developer ID or notarized, so macOS may block it.
> Right-click the app in Finder → **Open** → **Open**. If macOS says the app is "damaged", run:
>
> ```bash
> xattr -cr /Applications/Tikitaka.app
> ```

## Features

- **Tempo**: 30–300 BPM, slider, −10 / −5 / −1 / +1 / +5 / +10 step buttons, click the BPM number to type a value, tap tempo
- **Tempo marking**: shows the classical name for the current tempo (Largo, Adagio, Allegro, Presto…)
- **Beats**: 1–8 beats per bar; click a beat to cycle it through accent → normal → ghost → mute
- **Subdivision**: quarter notes, eighths, triplets, sixteenths
- **Views**: Bars or Numbers
- **Sound styles**: Classic Click, Woodblock, Drum Kit (all synthesized with Web Audio, no sample files)
- **Volume** control
- **Practice Timer**: 1 / 3 / 5 / 10 minutes, stops automatically
- **Backing Groove**: original synthesized drum patterns in 12 genres (Rock, Pop, Blues, Jazz, Bossa Nova, Forró, Reggae, Latin, Hip Hop / RnB, Gospel & Tribal, 6/8 Grooves), with previous / next to switch patterns
- **Tempo Trainer**: start BPM, target BPM, step size, and how many bars before each step
- **Gap Trainer**: play N bars, mute N bars, to check your inner time
- **Keyboard shortcuts**: Space start/stop, ← / → ±1 BPM, ↑ / ↓ ±5 BPM, T tap tempo
- Settings are saved automatically

## How it works

`src/audio.js` uses a Web Audio "lookahead" scheduler: a timer wakes up regularly and schedules upcoming
clicks against the `AudioContext` clock roughly 120 ms in advance. Sounds are played at exact sample-accurate
times instead of whenever a JavaScript timer happens to fire, so the tempo does not drift.

## Run on macOS

Requires Node.js 18+ (`brew install node`).

```bash
git clone https://github.com/berataras/tikitaka.git
cd tikitaka
npm install
npm start
```

## Build a .dmg

```bash
npm run dist
```

The output goes to `dist/` (Apple Silicon and Intel). The app is not signed, so on first launch
right-click the app in Finder and choose **Open**.

## Project structure

```
main.js          Electron main process (window, Dock icon)
preload.js       Preload script
src/index.html   UI markup
src/styles.css   Styles
src/app.js       UI logic, settings, practice tools
src/audio.js     Audio engine: lookahead scheduler and synthesized sounds
src/grooves.js   Backing groove patterns
src/fonts/       Archivo font files
build/           App icon (SVG source, PNG, ICNS)
docs/            Screenshot
```

## Credits

The [Archivo](https://github.com/Omnibus-Type/Archivo) font is used under the SIL Open Font License; see `src/fonts/LICENSE`.
