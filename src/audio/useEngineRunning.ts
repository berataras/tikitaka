import { useSyncExternalStore } from 'react';
import { engine } from './metronome-engine';

const subscribe = (fn: () => void) => engine.subscribe(fn);
const getRunning = () => engine.running;

export const useEngineRunning = () => useSyncExternalStore(subscribe, getRunning);
