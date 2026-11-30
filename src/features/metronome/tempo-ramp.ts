export function rampBpm(from: number, to: number, step: number, every: number, count: number) {
  const dir = to >= from ? 1 : -1;
  const v = from + dir * Math.max(1, step) * Math.floor(count / Math.max(1, every));
  return dir > 0 ? Math.min(v, to) : Math.max(v, to);
}
