import { useCallback, useRef } from 'react';
import { metronomeSettings } from './metronome-settings';

export function useTapTempo() {
  const taps = useRef<number[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const tap = useCallback(() => {
    const now = performance.now();
    let list = taps.current;
    if (list.length && now - list[list.length - 1] > 2000) list = [];
    list = [...list, now].slice(-6);
    taps.current = list;
    if (list.length >= 2) {
      const diffs = list.slice(1).map((tm, i) => tm - list[i]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      metronomeSettings.setBpm(60000 / avg);
    }
    const b = buttonRef.current;
    if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 90); }
  }, []);

  return { tap, buttonRef };
}
