import { mapTracks } from '../../shared/pattern-core';
import type { IPattern } from '../../shared/pattern.types';
import type { IGroove, IGrooveOptions } from '../audio/audio.types';

export const MY_PATTERNS = 'My Patterns';

export function toGroove(p: IPattern, opts: IGrooveOptions = {}): IGroove {
  return {
    genre: MY_PATTERNS, name: p.name, id: p.id, spb: p.spb, beats: p.beats,
    len: p.bars.length * p.beats * p.spb,
    tracks: mapTracks((key) => p.bars.map((b) => b.tracks[key]).join('')),
    click: !!opts.click, loop: opts.loop !== false,
  };
}
