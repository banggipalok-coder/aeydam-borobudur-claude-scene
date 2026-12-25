// util.js — acak deterministik, noise, dan "Tukang": penyusun geometri dengan UV skala meter.
import * as T from './lib/three.module.js';
export const TAU = Math.PI * 2;
export const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const campur = (a, b, k) => a + (b - a) * k;
export const halus = (a, b, x) => { x = klem((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function acak(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, per = 0) {
  const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const m = per ? n => ((n % per) + per) % per : n => n;
  return campur(campur(h2(m(X), m(Y)), h2(m(X + 1), m(Y)), u), campur(h2(m(X), m(Y + 1)), h2(m(X + 1), m(Y + 1)), u), v);
}
export function fbm(x, y, o = 5, per = 0) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x + i * 17 * (per ? 0 : 1), y, per); n += a; a *= .5; x *= 2; y *= 2; per *= 2; } return s / n; }
export function bubung(x, y, o = 5) { let a = .5, s = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x + i * 31, y - i * 11) * 2 - 1); r *= r * w; w = klem(r * 1.6); s += a * r; n += a; a *= .5; x *= 2.05; y *= 2.05; } return s / n; }

// Semua bangunan dibuat lewat kelas ini supaya kepadatan tekstur batu selalu sama (tidak melar).
export class Tukang {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.m = null; }
  _v(p, n, u, c) {
    let [x, y, z] = p, [a, b, d] = n;
    if (this.m) { const k = this.m; [x, z] = [k.c * x + k.s * z, -k.s * x + k.c * z]; [a, d] = [k.c * a + k.s * d, -k.s * a + k.c * d]; }
    this.p.push(x, y, z); this.n.push(a, b, d); this.u.push(u[0], u[1]); this.c.push(c, c, c); return this.p.length / 3 - 1;
  }
  putar(r) { this.m = r ? { c: Math.cos(r), s: Math.sin(r) } : null; return this; }
  quad(a, b, c, d, n, u, k = [1, 1, 1, 1]) { const q = [a, b, c, d].map((p, j) => this._v(p, Array.isArray(n[0]) ? n[j] : n, u[j], k[j])); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  tri(a, b, c, n, u, k = [1, 1, 1]) { const q = [a, b, c].map((p, j) => this._v(p, n[j], u[j], k[j])); this.i.push(...q); }
  // kotak berpijak di y0; ao = gelap di kaki
  kotak(x0, x1, y0, y1, z0, z1, { ao = .62, du = 0, dv = 0, atas = 1, bawah = false } = {}) {
    const K = [ao, ao, 1, 1], f = (a, b, c, d, n, ux) => this.quad(a, b, c, d, n, [[ux[0] + du, y0 + dv], [ux[1] + du, y0 + dv], [ux[1] + du, y1 + dv], [ux[0] + du, y1 + dv]], K);
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [x0, x1]);
    f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [-x1, -x0]);
    f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [-z1, -z0]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [z0, z1]);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [[x0 + du, -z1], [x1 + du, -z1], [x1 + du, -z0], [x0 + du, -z0]], [atas, atas, atas, atas]);
    if (bawah) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [.4, .4, .4, .4]);
  }
  // bubut: profil [[r,y],...] dari bawah ke atas
  bubut(prof, seg, cx = 0, cy = 0, cz = 0, { tajam = 50, ao = null } = {}) {
    let v = 0;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], L = Math.hypot(r1 - r0, y1 - y0); if (L < 1e-5) continue;
      const nn = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
      const me = nn(prof[j], prof[j + 1]), mix = (o) => { if (!o) return me; const d = o[0] * me[0] + o[1] * me[1]; if (d < Math.cos(tajam * Math.PI / 180)) return me; const x = o[0] + me[0], y = o[1] + me[1], l = Math.hypot(x, y); return [x / l, y / l]; };
      const a = mix(j ? nn(prof[j - 1], prof[j]) : null), b = mix(j < prof.length - 2 ? nn(prof[j + 1], prof[j + 2]) : null), R = Math.max(r0, r1);
      const k0 = ao ? ao(j) : 1, k1 = ao ? ao(j + 1) : 1;
      for (let s = 0; s < seg; s++) {
        const t0 = s / seg * TAU, t1 = (s + 1) / seg * TAU, S0 = Math.sin(t0), C0 = Math.cos(t0), S1 = Math.sin(t1), C1 = Math.cos(t1);
        const P = (r, y, S, C) => [cx + r * S, cy + y, cz + r * C], N = (q, S, C) => [q[0] * S, q[1], q[0] * C];
        this.quad(P(r0, y0, S0, C0), P(r0, y0, S1, C1), P(r1, y1, S1, C1), P(r1, y1, S0, C0), [N(a, S0, C0), N(a, S1, C1), N(b, S1, C1), N(b, S0, C0)], [[t0 * R, v], [t1 * R, v], [t1 * R, v + L], [t0 * R, v + L]], [k0, k0, k1, k1]);
      }
      v += L;
    }
  }
  bola(cx, cy, cz, rx, ry, rz, a = 10, b = 6) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const P = (i, j) => { const t = i / a * TAU, f = j / b * Math.PI - Math.PI / 2, n = [Math.cos(f) * Math.sin(t), Math.sin(f), Math.cos(f) * Math.cos(t)]; return [[cx + n[0] * rx, cy + n[1] * ry, cz + n[2] * rz], n, [t * rx, f * ry]]; }; const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; this.quad(...q.map(x => x[0]), q.map(x => x[1]), q.map(x => x[2])); } }
  jadi() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
