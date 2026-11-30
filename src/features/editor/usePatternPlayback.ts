import { useCallback, useEffect, useRef, useState } from 'react';
import { toGroove } from '../../patterns/pattern-groove';
import { engine } from '../../audio/metronome-engine';
import { metronomeSettings } from '../metronome/metronome-settings';
import { rampBpm } from '../metronome/tempo-ramp';
import { useLatest } from '../../hooks/useLatest';
import type { IGrooveStep } from '../../audio/audio.types';
import type { IPlaybackOptions } from './editor.types';

const COUNT_IN = 3;

export function usePatternPlayback({ cur, loop, clickOn, countIn, range, ramp, open }: IPlaybackOptions) {
  const [playing, setPlaying] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [ramping, setRamping] = useState(false);
  const countTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [playhead, setPlayhead] = useState(-1);
  const playingRef = useRef(false);
  const rampingRef = useRef(false);
  const startStep = useRef(0);
  const offset = useRef(0);
  const queue = useRef<IGrooveStep[]>([]);
  const latest = useLatest({ cur, loop, clickOn, range, ramp });

  const cancelCount = useCallback(() => {
    clearTimeout(countTimer.current);
    countTimer.current = undefined;
    setCountdown(0);
  }, []);

  const stopPlay = useCallback(() => {
    cancelCount();
    if (!playingRef.current) return;
    playingRef.current = false;
    setPlaying(false);
    if (rampingRef.current) {
      rampingRef.current = false;
      setRamping(false);
      const p = latest.current.cur;
      if (p) metronomeSettings.setBpm(p.bpm);
    }
    engine.stop();
    engine.metronomeSilent = false;
    engine.onGrooveStep = null;
    engine.onPatternEnd = null;
    queue.current = [];
    setPlayhead(startStep.current > 0 ? startStep.current : -1);
  }, [cancelCount, latest]);

  const startPlay = useCallback(() => {
    const { cur: p, loop: lp, clickOn: click, range: r, ramp: rp } = latest.current;
    if (!p) return;
    if (engine.running) engine.stop();
    const first = r ? r.from : 0;
    const end = r ? r.to + 1 : p.bars.length * p.beats * p.spb;
    if (startStep.current < first || startStep.current >= end) startStep.current = first;
    offset.current = first;
    playingRef.current = true;
    setPlaying(true);
    queue.current = [];
    engine.metronomeSilent = true;
    engine.setGroove(toGroove(p, { loop: lp, click, steps: r }));
    let loops = 0, started = false;
    if (rp && lp) {
      rampingRef.current = true;
      setRamping(true);
      metronomeSettings.setBpm(rp.start);
    }
    engine.onGrooveStep = (info) => {
      if (info.step === 0 && started) {
        loops++;
        const plan = latest.current.ramp;
        if (plan && latest.current.loop) metronomeSettings.setBpm(rampBpm(plan.start, plan.target, plan.step, plan.every, loops));
      }
      started = true;
      queue.current.push({ time: info.time, step: info.step + offset.current });
    };
    engine.onPatternEnd = (t) => {
      const now = engine.ctx ? engine.ctx.currentTime : t;
      setTimeout(() => { startStep.current = 0; stopPlay(); }, Math.max(0, (t - now) * 1000));
    };
    engine.start({ grooveStep: startStep.current - first });
  }, [stopPlay, latest]);

  const startCount = useCallback(() => {
    const tick = (n: number) => {
      if (n === 0) { cancelCount(); startPlay(); return; }
      setCountdown(n);
      engine.cue(n === COUNT_IN);
      countTimer.current = setTimeout(() => tick(n - 1), 1000);
    };
    tick(COUNT_IN);
  }, [cancelCount, startPlay]);

  const toggle = useCallback(() => {
    if (playingRef.current || countTimer.current) stopPlay();
    else if (countIn) startCount();
    else startPlay();
  }, [countIn, startCount, startPlay, stopPlay]);

  useEffect(() => () => clearTimeout(countTimer.current), []);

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
    if (!playingRef.current || !cur) return;
    offset.current = range ? range.from : 0;
    engine.replaceGroove(toGroove(cur, { loop, click: clickOn, steps: range }));
  }, [cur, loop, clickOn, range]);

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

  return { playing, countdown, ramping, playhead, startPlay, stopPlay, toggle, seek, rewind };
}
