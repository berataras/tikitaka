import { useCallback, useEffect, useRef, useState } from 'react';
import { toGroove } from '../../patterns/pattern-groove';
import { engine } from '../../audio/metronome-engine';
import { useLatest } from '../../hooks/useLatest';
import type { IGrooveStep } from '../../audio/audio.types';
import type { IPlaybackOptions } from './editor.types';

export function usePatternPlayback({ cur, loop, clickOn, open }: IPlaybackOptions) {
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(-1);
  const playingRef = useRef(false);
  const startStep = useRef(0);
  const queue = useRef<IGrooveStep[]>([]);
  const latest = useLatest({ cur, loop, clickOn });

  const stopPlay = useCallback(() => {
    if (!playingRef.current) return;
    playingRef.current = false;
    setPlaying(false);
    engine.stop();
    engine.metronomeSilent = false;
    engine.onGrooveStep = null;
    engine.onPatternEnd = null;
    queue.current = [];
    setPlayhead(startStep.current > 0 ? startStep.current : -1);
  }, []);

  const startPlay = useCallback(() => {
    const { cur: p, loop: lp, clickOn: click } = latest.current;
    if (!p) return;
    if (engine.running) engine.stop();
    playingRef.current = true;
    setPlaying(true);
    queue.current = [];
    engine.metronomeSilent = true;
    engine.setGroove(toGroove(p, { loop: lp, click }));
    engine.onGrooveStep = (info) => queue.current.push(info);
    engine.onPatternEnd = (t) => {
      const now = engine.ctx ? engine.ctx.currentTime : t;
      setTimeout(() => { startStep.current = 0; stopPlay(); }, Math.max(0, (t - now) * 1000));
    };
    if (startStep.current >= p.bars.length * p.beats * p.spb) startStep.current = 0;
    engine.start({ grooveStep: startStep.current });
  }, [stopPlay, latest]);

  const toggle = useCallback(() => (playingRef.current ? stopPlay() : startPlay()), [startPlay, stopPlay]);

  const seek = useCallback((step: number) => {
    if (step < 0) return false;
    startStep.current = step;
    stopPlay();
    setPlayhead(step);
    return true;
  }, [stopPlay]);

  const rewind = useCallback(() => {
    startStep.current = 0;
    stopPlay();
    setPlayhead(-1);
  }, [stopPlay]);

  useEffect(() => {
    if (playingRef.current && cur) engine.replaceGroove(toGroove(cur, { loop, click: clickOn }));
  }, [cur, loop, clickOn]);

  useEffect(() => {
    if (!open || !playing) return;
    let raf = 0;
    const draw = () => {
      const ctx = engine.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        let step: number | null = null;
        while (queue.current.length && queue.current[0].time <= now) step = queue.current.shift()?.step ?? step;
        if (step !== null) setPlayhead(step);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [open, playing]);

  return { playing, playhead, startPlay, stopPlay, toggle, seek, rewind };
}
