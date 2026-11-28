// Desenin davul notası: VexFlow ile perküsyon portesine çizer.
// Eller (zil, trampet, tomlar) sapı yukarı bir ses, ayaklar (kick, hi-hat pedalı) sapı aşağı ikinci ses.
window.DrumNotation = (() => {
  const VF = Vex.Flow;
  const { Renderer, Stave, StaveNote, GhostNote, Voice, Formatter, Beam, Tuplet, Articulation, Annotation, Dot, Fraction, Parenthesis, Modifier } = VF;

  // Standart davul anahtarı (porte üzerindeki yerler)
  const KEYS = {
    crash: 'a/5/x2', ride: 'f/5/x2', hihat: 'g/5/x2', openhat: 'g/5/x2',
    tom1: 'e/5', tom2: 'd/5', tom3: 'a/4', snare: 'c/5', cross: 'c/5/x2',
    kick: 'f/4', pedal: 'd/4/x2',
  };
  const HANDS = ['crash', 'ride', 'hihat', 'openhat', 'tom1', 'tom2', 'snare', 'cross', 'tom3'];
  const FEET = ['kick', 'pedal'];
  const DUR = { 2: { 1: ['8', 0], 2: ['q', 0] }, 4: { 1: ['16', 0], 2: ['8', 0], 3: ['8', 1], 4: ['q', 0] } };
  const TUPLET_UNIT = { 3: '8', 6: '16' };
  const INK = '#141414';

  // Bir vuruş içindeki parçalar: [{start, len, rest}]
  function segments(onsets, spb) {
    const out = [];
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
        // 3 adımlık es yerine 2 + 1 (okunması daha kolay)
        if (j - i === 3) { out.push({ start: i, len: 2, rest: true }); out.push({ start: i + 2, len: 1, rest: true }); }
        else out.push({ start: i, len: j - i, rest: true });
      } else out.push({ start: i, len: j - i, rest: false });
      i = j;
    }
    return out;
  }

  function buildVoice(bar, keys, spb, beats, barIdx, up, sticking, emptyBar) {
    const n = beats * spb;
    const hitAt = (s) => keys.filter((k) => bar.tracks[k][s] !== '.');
    const any = [...Array(n).keys()].some((s) => hitAt(s).length);
    const notes = [], beams = [], tuplets = [], stick = [], marks = [];
    for (let b = 0; b < beats; b++) {
      if (!any) {
        // Boş ölçü: ellerin sesinde tek bir ölçü esi, ayaklarda görünmez dolgu
        if (up && emptyBar && b === 0) notes.push(new StaveNote({ keys: ['d/5'], duration: 'wr', align_center: true }));
        else if (!up || !emptyBar) notes.push(new GhostNote({ duration: 'q' }));
        continue;
      }
      const onsets = [...Array(spb).keys()].map((i) => hitAt(b * spb + i).length > 0);
      const beatNotes = [];
      segments(onsets, spb).forEach((seg) => {
        const step = b * spb + seg.start;
        const [dur, dots] = seg.whole ? ['q', 0] : TUPLET_UNIT[spb] ? [TUPLET_UNIT[spb], 0] : DUR[spb][seg.len];
        let note;
        if (seg.rest) {
          note = new StaveNote({ keys: [up ? 'e/5' : 'd/4'], duration: dur + 'r', dots, stem_direction: up ? 1 : -1 });
        } else {
          const hits = hitAt(step);
          const keyList = [...new Set(hits.map((k) => KEYS[k]))];
          note = new StaveNote({ keys: keyList, duration: dur, dots, stem_direction: up ? 1 : -1, auto_stem: false });
          let accent = false, open = false;
          keyList.forEach((key, idx) => {
            const lv = hits.filter((k) => KEYS[k] === key).map((k) => bar.tracks[k][step]);
            if (lv.includes('X')) accent = true;
            if (lv.every((c) => c === 'g')) {
              note.addModifier(new Parenthesis(Modifier.Position.LEFT), idx);
              note.addModifier(new Parenthesis(Modifier.Position.RIGHT), idx);
            }
          });
          if (hits.includes('openhat')) open = true;
          if (accent) note.addModifier(new Articulation('a>').setPosition(up ? Modifier.Position.ABOVE : Modifier.Position.BELOW), 0);
          if (open) note.addModifier(new Annotation('o').setVerticalJustification(Annotation.VerticalJustify.TOP).setFont('Archivo', 11, 'bold'), 0);
          marks.push({ note, step: barIdx * n + step });
          if (sticking && sticking[step] !== '.') stick.push({ note, text: sticking[step] });
        }
        if (dots) Dot.buildAndAttach([note], { all: true });
        beatNotes.push(note);
      });
      if (TUPLET_UNIT[spb] && beatNotes.length === spb) {
        tuplets[b] = new Tuplet(beatNotes, { num_notes: spb, notes_occupied: spb === 3 ? 2 : 4, location: up ? 1 : -1, bracketed: false, ratioed: false });
      }
      const beamable = beatNotes.filter((x) => !x.isRest() && ['8', '16'].includes(x.getDuration()));
      if (beamable.length > 1) beams.push(new Beam(beamable));
      notes.push(...beatNotes);
    }
    const voice = new Voice({ num_beats: beats, beat_value: 4 }).setMode(Voice.Mode.SOFT);
    voice.addTickables(notes);
    return { voice, beams, tuplets, stick, marks };
  }

  // opts.firstMeasure: ilk ölçünün numarası, opts.noEnd: son çift çizgiyi çizme (tek bar önizlemesi için)
  function render(el, p, opts = {}) {
    el.innerHTML = '';
    const W = Math.max(300, el.clientWidth - 8);
    const n = p.beats * p.spb;
    const head = 78; // nota anahtarı + ölçü işareti
    const barW = (first) => Math.min(W - 10, Math.max(170, n * (p.spb >= 4 ? 24 : 34) + 30) + (first ? head : 0));
    // Satırlara yerleştir
    const lines = [];
    let x = 0;
    p.bars.forEach((bar, i) => {
      if (!lines.length || x + barW(false) > W - 10) { lines.push([]); x = 0; }
      const first = lines[lines.length - 1].length === 0;
      const w = barW(first);
      lines[lines.length - 1].push({ i, x, w, first });
      x += w;
    });
    const LH = 150, TOP = 40;
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(W, lines.length * LH + 30);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK); ctx.setStrokeStyle(INK);

    lines.forEach((line, li) => {
      line.forEach(({ i, x: bx, w, first }) => {
        const bar = p.bars[i];
        const stave = new Stave(bx + 4, li * LH + TOP, w, { space_above_staff_ln: 2 });
        if (first) stave.addClef('percussion');
        if (i === 0 || first) stave.addTimeSignature(`${p.beats}/4`);
        if (i === p.bars.length - 1 && !opts.noEnd) stave.setEndBarType(VF.Barline.type.END);
        stave.setMeasure(i + (opts.firstMeasure || 1));
        stave.setContext(ctx).draw();

        const emptyBar = !Object.values(bar.tracks).some((t) => /[^.]/.test(t));
        const hands = buildVoice(bar, HANDS, p.spb, p.beats, i, true, bar.sticking, emptyBar);
        const feet = buildVoice(bar, FEET, p.spb, p.beats, i, false, null, emptyBar);
        new Formatter().joinVoices([hands.voice, feet.voice]).formatToStave([hands.voice, feet.voice], stave);
        hands.voice.draw(ctx, stave); feet.voice.draw(ctx, stave);
        [...hands.beams, ...feet.beams].forEach((b) => b.setContext(ctx).draw());
        // Triole rakamı bir kez: önce ellerin üstünde, eller boşsa ayakların altında
        for (let b = 0; b < p.beats; b++) {
          const t = hands.tuplets[b] || feet.tuplets[b];
          if (t) t.setContext(ctx).draw();
        }
        // Oynatma çizgisi için her notaya adım sınıfı (s<adım>)
        [...hands.marks, ...feet.marks].forEach(({ note, step }) => {
          const g = el.querySelector('#vf-' + note.getAttribute('id'));
          if (g) g.classList.add('s' + step);
        });
        // Sticking (R / L) portenin üstünde, notanın hizasında
        const y = stave.getYForLine(0) - 46;
        hands.stick.forEach(({ note, text }) => {
          ctx.save(); ctx.setFont('Archivo', 11, 'bold'); ctx.setFillStyle('#5b4ba8');
          ctx.fillText(text, note.getAbsoluteX() + 1, y);
          ctx.restore();
        });
      });
    });
  }

  return { render };
})();
