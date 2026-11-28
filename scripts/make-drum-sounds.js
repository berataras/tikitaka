// Davul seslerini Tikitaka için hazırlar: kaynak klasördeki ses dosyalarını src/sounds/ altına
// tk-<anahtar>.ogg adıyla, başındaki sessizlik kırpılmış, tepe noktası -6 dBFS'e normalize edilmiş Opus (.ogg) olarak yazar.
// Kullanım: node scripts/make-drum-sounds.js "<kaynak klasör>" [çıkış klasörü = src/sounds]
// Kaynak klasörde her enstrüman kendi anahtarıyla adlandırılmış bir ses dosyası olmalı:
// <anahtar>.mp3, <anahtar>.wav vb. (ör. kick.wav, hihat.mp3). Bulunamayan anahtar uyarıyla atlanır.
// Ghost / normal / accent farkı dosyada değil, src/audio.js içinde gain ile yapılır.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SRC = process.argv[2];
const OUT = process.argv[3] || path.join(__dirname, '..', 'src', 'sounds');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const TARGET_DB = -6, SR = 48000;
// Enstrüman anahtarları (çıktı: src/sounds/tk-<anahtar>.ogg)
const KEYS = ['kick', 'snare', 'cross', 'tom1', 'tom2', 'tom3', 'hihat', 'openhat', 'pedal', 'crash', 'ride'];
const AUDIO_EXT = ['.mp3', '.wav', '.aif', '.aiff', '.flac', '.ogg', '.m4a'];
if (!SRC) { console.error('Kaynak klasör gerekli'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

const ff = (args, opts) => execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { maxBuffer: 1 << 28, ...opts });
const peakOf = (file) => {
  const b = ff(['-i', file, '-f', 'f32le', '-ar', String(SR), '-']);
  const d = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
  let p = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; }
  return p;
};
const db = (x) => 20 * Math.log10(x);
// Baştaki sessizliği kırp (MP3 kodlayıcı gecikmesi dahil), sonda 40 ms'lik kısa sönüm
const chain = (gain, dur) => `silenceremove=start_periods=1:start_threshold=-50dB,afade=t=out:st=${(dur - 0.04).toFixed(3)}:d=0.04,volume=${gain}`;
const durOf = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// Klasördeki <anahtar>.<ses uzantısı> dosyasını bulur (büyük/küçük harf fark etmez)
const files = fs.readdirSync(SRC);
const findSource = (key) => files.find((f) => {
  const ext = path.extname(f).toLowerCase();
  return AUDIO_EXT.includes(ext) && path.basename(f, path.extname(f)).toLowerCase() === key;
});

for (const key of KEYS) {
  const file = findSource(key);
  if (!file) { console.warn(`${key}: kaynak dosya bulunamadı, atlandı`); continue; }
  const src = path.join(SRC, file), dst = path.join(OUT, `tk-${key}.ogg`);
  const raw = peakOf(src);
  const dur = durOf(src);
  let gain = Math.pow(10, TARGET_DB / 20) / raw, peak = 0;
  // Opus kodlaması tepeyi biraz oynatabilir: çözülmüş dosyayı ölç, hedefe oturana kadar düzelt
  for (let i = 0; i < 4; i++) {
    ff(['-i', src, '-af', chain(gain, dur), '-ar', String(SR), '-c:a', 'libopus', '-b:a', '96k', dst]);
    peak = peakOf(dst);
    if (Math.abs(db(peak) - TARGET_DB) < 0.15) break;
    gain *= Math.pow(10, TARGET_DB / 20) / peak;
  }
  console.log(`${key.padEnd(8)} ${file.padEnd(16)} source peak ${db(raw).toFixed(1)} dBFS -> ${db(peak).toFixed(2)} dBFS, ${fs.statSync(dst).size} B`);
}
