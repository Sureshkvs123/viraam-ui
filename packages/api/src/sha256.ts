const K: number[] = [];
const H0: number[] = [];
(() => {
  const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) | 0;
  let n = 2;
  let i = 0;
  while (i < 64) {
    let prime = true;
    for (let f = 2; f * f <= n; f++) if (n % f === 0) { prime = false; break; }
    if (prime) {
      if (i < 8) H0[i] = frac(Math.pow(n, 1 / 2));
      K[i] = frac(Math.pow(n, 1 / 3));
      i++;
    }
    n++;
  }
})();

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

// Synchronous SHA-256 (hex) so the mock audit chain works on plain http too.
export function sha256(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const l = bytes.length;
  const total = ((l + 8) >> 6) * 16 + 16;
  const words = new Array<number>(total).fill(0);
  for (let i = 0; i < l; i++) words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  words[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  words[total - 2] = Math.floor((l * 8) / 4294967296);
  words[total - 1] = (l * 8) | 0;
  const h = H0.slice();
  const w = new Array<number>(64);
  for (let j = 0; j < total; j += 16) {
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = words[j + i] | 0;
      else {
        const x = w[i - 15], y = w[i - 2];
        const s0 = rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3);
        const s1 = rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
