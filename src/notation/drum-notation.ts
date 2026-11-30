import {
  Annotation, AnnotationVerticalJustify, Articulation, BarlineType, Beam, Dot, Formatter, GhostNote, ModifierPosition,
  Parenthesis, Renderer, Stave, StaveNote, Tuplet, Voice, VoiceMode,
} from 'vexflow/bravura';
import type { Note } from 'vexflow/bravura';
import type { TInstrumentKey } from '../../shared/pattern.types';
import type { ILayoutBar, INoteAt, INotationInput, INotationBox, INotationLayout, INotationOptions, INotationStep, ISegment, IVoiceInput, IVoiceParts } from './notation.types';

const KEYS: Record<TInstrumentKey, string> = {
  crash: 'a/5/x2', ride: 'f/5/x2', hihat: 'g/5/x2', openhat: 'g/5/x2',
  tom1: 'e/5', tom2: 'd/5', tom3: 'a/4', snare: 'c/5', cross: 'c/5/x2',
  kick: 'f/4', pedal: 'd/4/x2',
};
const HANDS: TInstrumentKey[] = ['crash', 'ride', 'hihat', 'openhat', 'tom1', 'tom2', 'snare', 'cross', 'tom3'];
const FEET: TInstrumentKey[] = ['kick', 'pedal'];
const DUR: Record<number, Record<number, [string, number]>> = { 2: { 1: ['8', 0], 2: ['q', 0] }, 4: { 1: ['16', 0], 2: ['8', 0], 3: ['8', 1], 4: ['q', 0] } };
const TUPLET_UNIT: Record<number, string> = { 3: '8', 6: '16' };
const INK = '#141414';

function segments(onsets: boolean[], spb: number): ISegment[] {
  const out: ISegment[] = [];
  if (!onsets.some(Boolean)) return [{ start: 0, len: spb, rest: true, whole: true }];
  if (TUPLET_UNIT[spb]) {
    for (let i = 0; i < spb; i++) out.push({ start: i, len: 1, rest: !onsets[i] });
    return out;
  }
  let i = 0;
  while (i < spb) {
    let j = i + 1;
    while (j < spb && !onsets[j]) j++;
    if (!onsets[i]) {
      if (j - i === 3) { out.push({ start: i, len: 2, rest: true }); out.push({ start: i + 2, len: 1, rest: true }); }
      else out.push({ start: i, len: j - i, rest: true });
    } else out.push({ start: i, len: j - i, rest: false });
    i = j;
  }
  return out;
}

function buildVoice({ bar, keys, spb, beats, barIdx, up, sticking, emptyBar }: IVoiceInput): IVoiceParts {
  const n = beats * spb;
  const hitAt = (s: number) => keys.filter((k) => bar.tracks[k][s] !== '.');
  const any = [...Array(n).keys()].some((s) => hitAt(s).length);
  const notes: Note[] = [];
  const parts: IVoiceParts = { voice: new Voice({ num_beats: beats, beat_value: 4 }), beams: [], tuplets: [], stick: [], marks: [], anchors: [] };
  for (let b = 0; b < beats; b++) {
    if (!any) {
      if (up && emptyBar && b === 0) notes.push(new StaveNote({ keys: ['d/5'], duration: 'wr', align_center: true }));
      else if (!up || !emptyBar) notes.push(new GhostNote({ duration: 'q' }));
      continue;
    }
    const onsets = [...Array(spb).keys()].map((i) => hitAt(b * spb + i).length > 0);
    const beatNotes: StaveNote[] = [];
    segments(onsets, spb).forEach((seg) => {
      const step = b * spb + seg.start;
      const [dur, dots] = seg.whole ? ['q', 0] : TUPLET_UNIT[spb] ? [TUPLET_UNIT[spb], 0] : DUR[spb][seg.len];
      let note: StaveNote;
      if (seg.rest) {
        note = new StaveNote({ keys: [up ? 'e/5' : 'd/4'], duration: dur + 'r', dots, stem_direction: up ? 1 : -1 });
      } else {
        const hits = hitAt(step);
        const keyList = [...new Set(hits.map((k) => KEYS[k]))];
        note = new StaveNote({ keys: keyList, duration: dur, dots, stem_direction: up ? 1 : -1, auto_stem: false });
        let accent = false;
        keyList.forEach((key, idx) => {
          const lv = hits.filter((k) => KEYS[k] === key).map((k) => bar.tracks[k][step]);
          if (lv.includes('X')) accent = true;
          if (lv.every((c) => c === 'g')) {
            note.addModifier(new Parenthesis(ModifierPosition.LEFT), idx);
            note.addModifier(new Parenthesis(ModifierPosition.RIGHT), idx);
          }
        });
        if (accent) note.addModifier(new Articulation('a>').setPosition(up ? ModifierPosition.ABOVE : ModifierPosition.BELOW), 0);
        if (hits.includes('openhat')) note.addModifier(new Annotation('o').setVerticalJustification(AnnotationVerticalJustify.TOP).setFont('Archivo', 11, 'bold'), 0);
        parts.marks.push({ note, step: barIdx * n + step });
        if (sticking && sticking[step] !== '.') parts.stick.push({ note, text: sticking[step] });
      }
      parts.anchors.push({ note, step });
      if (dots) Dot.buildAndAttach([note], { all: true });
      beatNotes.push(note);
    });
    if (TUPLET_UNIT[spb] && beatNotes.length === spb) {
      parts.tuplets[b] = new Tuplet(beatNotes, { num_notes: spb, notes_occupied: spb === 3 ? 2 : 4, location: up ? 1 : -1, bracketed: false, ratioed: false });
    }
    const beamable = beatNotes.filter((x) => !x.isRest() && ['8', '16'].includes(x.getDuration()));
    if (beamable.length > 1) parts.beams.push(new Beam(beamable));
    notes.push(...beatNotes);
  }
  parts.voice.setMode(VoiceMode.SOFT);
  parts.voice.addTickables(notes);
  return parts;
}

const HEAD = 78;
const stepsWidth = (n: number, spb: number) => Math.max(170, n * (spb >= 4 ? 24 : 34) + 30);

export const firstBarWidth = (beats: number, spb: number) => stepsWidth(beats * spb, spb) + HEAD;

export function renderNotation(el: HTMLDivElement, p: INotationInput, opts: INotationOptions = {}): INotationLayout {
  el.innerHTML = '';
  const cs = getComputedStyle(el);
  const n = p.beats * p.spb;
  const natural = stepsWidth(n, p.spb);
  const room = Math.max(300, el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
  const W = opts.fit ? Math.max(room, natural + HEAD + 10) : room;
  const barW = (first: boolean) => Math.min(W - 10, natural + (first ? HEAD : 0));
  const lines: ILayoutBar[][] = [];
  let x = 0;
  p.bars.forEach((_bar, i) => {
    if (!lines.length || x + barW(false) > W - 10) { lines.push([]); x = 0; }
    const line = lines[lines.length - 1];
    const first = line.length === 0;
    const w = barW(first);
    line.push({ i, x, w, first });
    x += w;
  });
  const LH = 150, TOP = 40;
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  const H = lines.length * LH + 30;
  renderer.resize(W, H);
  const svg = el.querySelector('svg');
  if (opts.fit && W > room && svg) {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.width = '100%';
    svg.style.height = 'auto';
  }
  const ctx = renderer.getContext();
  ctx.setFillStyle(INK); ctx.setStrokeStyle(INK);

  const steps: INotationStep[] = [];
  const bars: INotationBox[] = [];
  lines.forEach((line, li) => {
    line.forEach(({ i, x: bx, w, first }) => {
      const bar = p.bars[i];
      const stave = new Stave(bx + 4, li * LH + TOP, w, { space_above_staff_ln: 2 });
      if (first) stave.addClef('percussion');
      if (i === 0 || first) stave.addTimeSignature(`${p.beats}/4`);
      if (i === p.bars.length - 1 && !opts.noEnd) stave.setEndBarType(BarlineType.END);
      stave.setMeasure(i + (opts.firstMeasure || 1));
      stave.setContext(ctx).draw();

      const emptyBar = !Object.values(bar.tracks).some((t) => /[^.]/.test(t));
      const voice = { bar, spb: p.spb, beats: p.beats, barIdx: i, emptyBar };
      const hands = buildVoice({ ...voice, keys: HANDS, up: true, sticking: bar.sticking });
      const feet = buildVoice({ ...voice, keys: FEET, up: false, sticking: null });
      new Formatter().joinVoices([hands.voice, feet.voice]).formatToStave([hands.voice, feet.voice], stave);
      hands.voice.draw(ctx, stave); feet.voice.draw(ctx, stave);
      [...hands.beams, ...feet.beams].forEach((b) => b.setContext(ctx).draw());
      for (let b = 0; b < p.beats; b++) {
        const t = hands.tuplets[b] || feet.tuplets[b];
        if (t) t.setContext(ctx).draw();
      }
      [...hands.marks, ...feet.marks].forEach(({ note, step }: INoteAt) => {
        const g = el.querySelector('#vf-' + note.getAttribute('id'));
        if (g) g.classList.add('s' + step);
      });
      const xs: (number | null)[] = Array(n).fill(null);
      [...hands.anchors, ...feet.anchors].forEach(({ note, step }) => {
        const ax = note.getAbsoluteX() + 5;
        const cur = xs[step];
        if (cur === null || ax < cur) xs[step] = ax;
      });
      const startX = stave.getNoteStartX(), endX = stave.getNoteEndX();
      const top = stave.getYForLine(0) - 34, bottom = stave.getYForLine(4) + 34;
      bars[i] = { x: stave.getX(), w: stave.getWidth(), top: top - 24, bottom: bottom + 4, line: li };
      for (let s = 0; s < n; s++) {
        let sx = xs[s];
        if (sx === null) {
          let a = s - 1; while (a >= 0 && xs[a] === null) a--;
          let b = s + 1; while (b < n && xs[b] === null) b++;
          const ax = (a >= 0 ? xs[a] : null) ?? startX + 4, bx2 = (b < n ? xs[b] : null) ?? endX;
          const ai = a >= 0 ? a : -0.25, bi = b < n ? b : n;
          sx = ax + ((bx2 - ax) * (s - ai)) / (bi - ai);
          xs[s] = sx;
        }
        steps[i * n + s] = { x: sx, top, bottom, line: li };
      }
      const y = stave.getYForLine(0) - 46;
      hands.stick.forEach(({ note, text }) => {
        ctx.save(); ctx.setFont('Archivo', 11, 'bold'); ctx.setFillStyle('#5b4ba8');
        ctx.fillText(text, note.getAbsoluteX() + 1, y);
        ctx.restore();
      });
    });
  });
  return { steps, bars };
}
