// kamera.js — daftar shot. Tiap shot: kunci [detik, posisi, target, fov, roll]; di antaranya kurva halus + getar tangan tipis.
import { klem, campur } from './util.js';
const lunak = k => k * k * k * (k * (k * 6 - 15) + 10), keluar = k => 1 - (1 - k) ** 3, rata = k => k * k * (3 - 2 * k) * .55 + k * .45;
export const DURASI = 22.32, FPS = 30, FRAME = 670;
export const SHOT = [
  { nama: 'hook dolly push-in', a: 0, b: 2.62, gaya: rata, fokus: [0, 0, 44], R: 25, tajam: 1, k: [[0, [.95, .92, 55.0], [-.05, 2.35, 46], 52, -.012], [2.62, [.36, 1.12, 53.6], [-.10, 2.22, 46], 50, .01]] },
  { nama: 'close-up warga kaget', a: 2.62, b: 6.2, gaya: rata, fokus: [0, 0, 44], R: 20, tajam: 2, f: 'warga', k: [[2.62, [1.75, 1.35, 50.6], [.90, 1.72, 47], 40, 0], [6.2, [.55, 1.55, 49.75], [.95, 1.72, 47], 37, -.04]] },
  { nama: 'aerial orbit', a: 6.2, b: 10.06, gaya: rata, fokus: [0, 8, 2], R: 62, k: [[6.2, [56, 47, 84], [2, 12, -8], 50, -.03], [8.2, [30, 40, 92], [0, 13, -8], 50, 0], [10.06, [0, 31, 92], [-3, 14, -8], 49, .02]] },
  { nama: 'orbit kaki tangga', a: 10.06, b: 14.5, gaya: rata, fokus: [0, 2, 33], R: 22, tajam: 1, k: [[10.06, [-3.9, .95, 41.3], [-.12, 2.7, 33.8], 53, .02], [12.3, [-1.0, 1.1, 42.2], [-.22, 2.6, 33.8], 50, 0], [14.5, [1.9, 1.4, 41.0], [-.3, 2.25, 33.9], 47, -.015]] },
  { nama: 'puncak stupa', a: 14.5, b: 17.05, gaya: rata, fokus: [-6, 12, 5], R: 22, tajam: .5, k: [[14.5, [-4.9, 14.6, 16.4], [-7.6, 13.1, 4], 54, .015], [17.05, [-7.2, 13.7, 14.9], [-8.1, 12.75, 4], 50, -.01]] },
  { nama: 'tracking relief', a: 17.05, b: 19.86, gaya: k => k, fokus: [4, 2, 27], R: 20, tajam: 1, k: [[17.05, [4.2, 1.7, 32.9], [2.95, 2.35, 25.4], 47, .01], [19.86, [6.5, 2.0, 32.5], [5.4, 2.35, 25.4], 47, -.01]] },
  { nama: 'crane penutup', a: 19.86, b: DURASI, gaya: k => k < .22 ? k * .28 : .0616 + (1 - .0616) * lunak(.0 + (k - .22) / .78), fokus: [0, 6, 14], R: 52, k: [[19.86, [6.1, 2.1, 32.6], [5.35, 2.45, 25], 50, 0], [21.0, [9.5, 10, 46], [3.0, 7.0, 16], 52, .02], [DURASI, [14, 27, 74], [0, 11, 0], 52, 0]] },
];
const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
export function kameraPada(t) {
  const S = SHOT.find(s => t < s.b) || SHOT[SHOT.length - 1], K = S.k, q = S.gaya(klem((t - S.a) / (S.b - S.a))) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(q)), u = q - i;
  const A = K[Math.max(0, i - 1)], B = K[i], C = K[i + 1], D = K[Math.min(K.length - 1, i + 2)], g = (n, j) => cr(A[n][j], B[n][j], C[n][j], D[n][j], u), jauh = Math.hypot(...B[1].map((v, j) => v - B[2][j])) * .0011;
  const gt = (s, f) => (Math.sin(t * 1.7 * f + s) + .6 * Math.sin(t * 2.9 * f + s * 2.3)) * jauh;
  return { S, pos: [0, 1, 2].map(j => g(1, j) + gt(j * 2.1, 1)), lihat: [0, 1, 2].map(j => g(2, j) + gt(j * 1.3 + 4, .8)), fov: campur(B[3], C[3], u), roll: campur(B[4], C[4], u) };
}
