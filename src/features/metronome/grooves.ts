import type { IGroove } from '../../audio/audio.types';

const RAW: [genre: string, name: string, spb: number, kick: string, snare: string, hihat: string][] = [
  ['Rock', 'Straight Eighths', 4, 'x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.'],
  ['Rock', 'Half Time', 4, 'x.....x.........', '........x.......', 'x.x.x.x.x.x.x.x.'],
  ['Pop', 'Dance Floor', 4, 'x...x...x...x...', '....x.......x...', '..x...x...x...x.'],
  ['Pop', 'Radio', 4, 'x.....x...x.....', '....x.......x..g', 'xgxgxgxgxgxgxgxg'],
  ['Blues', 'Shuffle', 3, 'x.....x.....', '...x.....x..', 'x.xx.xx.xx.x'],
  ['Jazz', 'Swing Ride', 3, 'g.....g.....', '....g.....g.', 'x..x.xx..x.x'],
  ['Bossa Nova', 'Beachside', 4, 'x..xx..xx..xx..x', 'x..x..x...x..x..', 'xgxgxgxgxgxgxgxg'],
  ['Forró', 'Baião', 4, 'x..x....x..x....', '....x.......x...', '..x...x...x...x.'],
  ['Reggae', 'One Drop', 4, '........x.......', '........x.......', '..x...x...x...x.'],
  ['Latin', 'Tumbao', 4, '......x.......x.', '..x..x....x..x..', 'x.x.x.x.x.x.x.x.'],
  ['Hip Hop / RnB', 'Boom Bap', 4, 'x......x.xx.....', '....x.......x...', 'x.x.x.x.x.x.x.xx'],
  ['Gospel & Tribal', 'Earth', 4, 'x..x..x.x..x..x.', '....x..g....x..g', 'x.x.x.x.x.x.x.x.'],
  ['6/8 Grooves', 'Sway', 3, 'x.....x.....', '...x.....x..', 'xxxxxxxxxxxx'],
];

export const GROOVES: IGroove[] = RAW.map(([genre, name, spb, kick, snare, hihat]) => ({
  genre, name, spb, beats: kick.length / spb, len: kick.length,
  tracks: { hihat, kick, snare }, click: false, loop: true, offset: 0,
}));

export const GENRES = ['All', 'Rock', 'Pop', 'Blues', 'Jazz', 'Bossa Nova', 'Forró', 'Reggae', 'Latin', 'Hip Hop / RnB', 'Gospel & Tribal', '6/8 Grooves'];
