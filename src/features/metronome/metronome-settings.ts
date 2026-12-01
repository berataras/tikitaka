import { useSyncExternalStore } from 'react';
import { clamp, isArray, isRecord, LIMITS } from '../../../shared/pattern-core';
import { engine } from '../../audio/metronome-engine';
import { ACCENT_BEAT, NORMAL_BEAT, isBeatState, nextBeatState } from '../../audio/beat-states';
import type { TSound } from '../../audio/audio.types';
import type { IMetronomeSettings, TBeatView } from './metronome.types';

const KEY = 'tikitaka-settings';
const listeners = new Set<() => void>();

const SOUNDS: TSound[] = ['click', 'click-loud', 'wood', 'wood-loud', 'drums'];
const isSound = (v: unknown): v is TSound => SOUNDS.some((s) => s === v);
const isView = (v: unknown): v is TBeatView => v === 'bars' || v === 'numbers';
const numOr = (v: unknown, fallback: number) => (typeof v === 'number' && v ? v : fallback);

export const clampBpm = (v: number) => clamp(Math.round(v), LIMITS.bpm);

function read(): IMetronomeSettings {
  let raw: unknown = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('tempo-settings') || 'null'); } catch {}
  const s = isRecord(raw) ? raw : {};
  const genre = typeof s.genre === 'string' && s.genre ? s.genre : 'All';
  return {
    bpm: numOr(s.bpm, 120),
    beats: numOr(s.beats, 4),
    sub: numOr(s.sub, 1),
    sound: isSound(s.sound) ? s.sound : 'click',
    volume: typeof s.volume === 'number' ? s.volume : 100,
    beatStates: isArray(s.beatStates) && s.beatStates.length ? s.beatStates.map((v) => (isBeatState(v) ? v : NORMAL_BEAT)) : [ACCENT_BEAT, NORMAL_BEAT, NORMAL_BEAT, NORMAL_BEAT],
    view: isView(s.view) ? s.view : 'bars',
    genre: genre === 'Hepsi' ? 'All' : genre,
    grooveIdx: numOr(s.grooveIdx, 0),
  };
}

let settings = read();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
}

function set(patch: Partial<IMetronomeSettings>) {
  settings = { ...settings, ...patch };
  save();
  listeners.forEach((fn) => fn());
}

function setBpm(v: number) {
  const bpm = clampBpm(v);
  engine.setBpm(bpm);
  set({ bpm });
  return bpm;
}

function setBeats(n: number) {
  const beatStates = settings.beatStates.slice(0, n);
  while (beatStates.length < n) beatStates.push(NORMAL_BEAT);
  engine.setMeter(n, beatStates);
  set({ beats: n, beatStates });
}

function setSub(sub: number) {
  engine.setSubdivision(sub);
  set({ sub });
}

function cycleBeat(i: number) {
  const beatStates = settings.beatStates.map((v, j) => (j === i ? nextBeatState(v) : v));
  engine.setMeter(settings.beats, beatStates);
  set({ beatStates });
}

function setSound(sound: TSound) {
  engine.setSound(sound);
  set({ sound });
}

function setVolume(volume: number) {
  engine.setVolume(volume / 100);
  set({ volume });
}

engine.setSound(settings.sound);
engine.setSubdivision(settings.sub);
engine.setVolume(settings.volume / 100);
setBeats(settings.beats);
setBpm(settings.bpm);

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const metronomeSettings = {
  get: () => settings,
  setBpm,
  setBeats,
  setSub,
  cycleBeat,
  setSound,
  setVolume,
  setView: (view: TBeatView) => set({ view }),
  setGenre: (genre: string) => set({ genre, grooveIdx: 0 }),
  setGrooveIdx: (grooveIdx: number) => set({ grooveIdx }),
};

export const useMetronomeSettings = () => useSyncExternalStore(subscribe, metronomeSettings.get);
