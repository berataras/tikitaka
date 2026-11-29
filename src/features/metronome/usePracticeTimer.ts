import { useCallback, useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/metronome-engine';
import { useI18n } from '../../i18n/I18nProvider';
import { useLatest } from '../../hooks/useLatest';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function usePracticeTimer(running: boolean, onDone: () => void) {
  const { t } = useI18n();
  const [on, setOn] = useState(false);
  const [pick, setPick] = useState(5);
  const [min, setMin] = useState(0);
  const [readout, setReadout] = useState('');
  const interval = useRef<ReturnType<typeof setInterval>>(undefined);
  const minRef = useRef(min);
  const doneRef = useLatest(onDone);
  const tRef = useLatest(t);

  const arm = useCallback((minutes = minRef.current) => {
    clearInterval(interval.current);
    if (!minutes) { setReadout(''); return; }
    const end = performance.now() + minutes * 60000;
    const tick = () => {
      const left = (end - performance.now()) / 1000;
      if (left <= 0) { setReadout(tRef.current('metro.timerDone')); doneRef.current(); return; }
      setReadout(fmt(left));
    };
    tick();
    interval.current = setInterval(tick, 250);
  }, [doneRef, tRef]);

  useEffect(() => { if (!running) clearInterval(interval.current); }, [running]);
  useEffect(() => () => clearInterval(interval.current), []);

  function setMinutes(minutes: number) {
    minRef.current = minutes;
    setMin(minutes);
    if (engine.running) arm(minutes); else setReadout(minutes ? fmt(minutes * 60) : '');
  }

  return {
    on,
    pick,
    min,
    readout,
    arm,
    toggle: (checked: boolean) => { setOn(checked); setMinutes(checked ? pick : 0); },
    choose: (minutes: number) => { setPick(minutes); setMinutes(minutes); },
  };
}
