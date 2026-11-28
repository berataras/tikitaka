// Kendi yazdığımız basit davul desenleri. spb = vuruş başına adım (4 = onaltılık, 3 = triole).
// k = kick, s = snare, h = hi-hat, x = vuruş, g = hafif (ghost), . = boş
window.GROOVES = [
  { genre: 'Rock', name: 'Straight Eighths', spb: 4, k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  { genre: 'Rock', name: 'Half Time', spb: 4, k: 'x.....x.........', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
  { genre: 'Pop', name: 'Dance Floor', spb: 4, k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.' },
  { genre: 'Pop', name: 'Radio', spb: 4, k: 'x.....x...x.....', s: '....x.......x..g', h: 'xgxgxgxgxgxgxgxg' },
  { genre: 'Blues', name: 'Shuffle', spb: 3, k: 'x.....x.....', s: '...x.....x..', h: 'x.xx.xx.xx.x' },
  { genre: 'Jazz', name: 'Swing Ride', spb: 3, k: 'g.....g.....', s: '....g.....g.', h: 'x..x.xx..x.x' },
  { genre: 'Bossa Nova', name: 'Beachside', spb: 4, k: 'x..xx..xx..xx..x', s: 'x..x..x...x..x..', h: 'xgxgxgxgxgxgxgxg' },
  { genre: 'Forró', name: 'Baião', spb: 4, k: 'x..x....x..x....', s: '....x.......x...', h: '..x...x...x...x.' },
  { genre: 'Reggae', name: 'One Drop', spb: 4, k: '........x.......', s: '........x.......', h: '..x...x...x...x.' },
  { genre: 'Latin', name: 'Tumbao', spb: 4, k: '......x.......x.', s: '..x..x....x..x..', h: 'x.x.x.x.x.x.x.x.' },
  { genre: 'Hip Hop / RnB', name: 'Boom Bap', spb: 4, k: 'x......x.xx.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx' },
  { genre: 'Gospel & Tribal', name: 'Earth', spb: 4, k: 'x..x..x.x..x..x.', s: '....x..g....x..g', h: 'x.x.x.x.x.x.x.x.' },
  { genre: '6/8 Grooves', name: 'Sway', spb: 3, k: 'x.....x.....', s: '...x.....x..', h: 'xxxxxxxxxxxx' },
];
window.GENRES = ['All', 'Rock', 'Pop', 'Blues', 'Jazz', 'Bossa Nova', 'Forró', 'Reggae', 'Latin', 'Hip Hop / RnB', 'Gospel & Tribal', '6/8 Grooves'];
