import { useCallback, useEffect, useState } from 'react';
import { engine } from '../../audio/metronome-engine';
import { useEngineRunning } from '../../audio/useEngineRunning';
import { useI18n } from '../../i18n/I18nProvider';
import { metronomeSettings, useMetronomeSettings } from './metronome-settings';
import { usePracticeTimer } from './usePracticeTimer';
import { useTapTempo } from './useTapTempo';
import { BeatPanel } from './BeatPanel';
import { TempoControls } from './TempoControls';
import { MetronomeSettings } from './MetronomeSettings';
import { PracticeTimer } from './PracticeTimer';
import { BackingGroove } from './BackingGroove';
import { PracticeTools } from './PracticeTools';
import { PlayIcon, StopIcon } from '../editor/icons';
import { useLatest } from '../../hooks/useLatest';
import type { IMetronomeViewProps, ITrainer } from './metronome.types';

const TRAINER: ITrainer = { ttOn: false, ttStart: '80', ttEnd: '140', ttStep: '5', ttBars: '4', gapOn: false, gapPlay: '2', gapMute: '2' };
const num = (v: string) => +v || 0;

export function MetronomeView({ view, onOpenEditor }: IMetronomeViewProps) {
  const { t } = useI18n();
  const settings = useMetronomeSettings();
  const running = useEngineRunning();
  const [trainer, setTrainer] = useState(TRAINER);
  const trainerRef = useLatest(trainer);
  const editorOpen = view === 'editor';
  const editorOpenRef = useLatest(editorOpen);
  const { tap, buttonRef } = useTapTempo();

  const stop = useCallback(() => engine.stop(), []);
  const timer = usePracticeTimer(running, stop);
  const { arm } = timer;

  const start = useCallback(() => {
    const tr = trainerRef.current;
    if (tr.ttOn) metronomeSettings.setBpm(num(tr.ttStart));
    engine.start();
    arm();
  }, [arm, trainerRef]);

  const toggle = useCallback(() => (engine.running ? stop() : start()), [start, stop]);

  useEffect(() => {
    engine.onBar = (bar) => {
      const tr = trainerRef.current;
      if (!tr.ttOn || editorOpenRef.current) return;
      const from = num(tr.ttStart), to = num(tr.ttEnd), step = Math.max(1, num(tr.ttStep)), every = Math.max(1, num(tr.ttBars));
      const dir = to >= from ? 1 : -1;
      let v = from + dir * step * Math.floor(bar / every);
      v = dir > 0 ? Math.min(v, to) : Math.max(v, to);
      if (v !== metronomeSettings.get().bpm) metronomeSettings.setBpm(v);
    };
    engine.isBarMuted = (bar) => {
      const tr = trainerRef.current;
      if (!tr.gapOn || editorOpenRef.current) return false;
      const p = Math.max(1, num(tr.gapPlay)), m = Math.max(1, num(tr.gapMute));
      return bar % (p + m) >= p;
    };
    return () => {
      engine.onBar = null;
      engine.isBarMuted = () => false;
    };
  }, [trainerRef, editorOpenRef]);

  useEffect(() => {
    if (view !== 'metronome') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'number') return;
      const { bpm } = metronomeSettings.get();
      const key = e.key.toLowerCase();
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') metronomeSettings.setBpm(bpm + 1);
      else if (e.key === 'ArrowLeft') metronomeSettings.setBpm(bpm - 1);
      else if (e.key === 'ArrowUp') { e.preventDefault(); metronomeSettings.setBpm(bpm + 5); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); metronomeSettings.setBpm(bpm - 5); }
      else if (key === 't') tap();
      else if (key === 'e' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); onOpenEditor(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view, toggle, tap, onOpenEditor]);

  return (
    <div className="layout">
      <main className="stage">
        <BeatPanel settings={settings} />
        <TempoControls bpm={settings.bpm} onTap={tap} tapRef={buttonRef} />
        <button className="play" aria-label={t('metro.startStop')} onClick={toggle}>
          <span className="play-inner">
            {running ? <StopIcon /> : <PlayIcon />}
          </span>
        </button>
      </main>

      <aside className="settings">
        <MetronomeSettings settings={settings} />
        <h2 className="mt">{t('metro.practiceTools')}</h2>
        <PracticeTimer timer={timer} />
        <BackingGroove settings={settings} editorOpen={editorOpen} />
        <PracticeTools trainer={trainer} onChange={(patch) => setTrainer((prev) => ({ ...prev, ...patch }))} />
      </aside>
    </div>
  );
}
