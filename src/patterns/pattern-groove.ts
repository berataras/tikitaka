import { mapTracks } from '../../shared/pattern-core';
import type { IPattern } from '../../shared/pattern.types';
import type { IGroove, IGrooveOptions } from '../audio/audio.types';

export const MY_PATTERNS = 'My Patterns';

export function toGroove(p: IPattern, opts: IGrooveOptions = {}): IGroove {
  const total = p.bars.length * p.beats * p.spb;
  const from = opts.steps ? opts.steps.from : 0;
  const to = opts.steps ? opts.steps.to + 1 : total;
  return {
    genre: MY_PATTERNS, name: p.name, id: p.id, spb: p.spb, beats: p.beats,
    len: to - from,
    tracks: mapTracks((key) => p.bars.map((b) => b.tracks[key]).join('').slice(from, to)),
    click: !!opts.click, loop: opts.loop !== false, offset: from,
  };
}
