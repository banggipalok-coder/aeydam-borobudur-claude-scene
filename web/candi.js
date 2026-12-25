// candi.js — Borobudur: alas, 5 teras berundak-lekuk, 3 teras bundar, 72 stupa lonceng berlubang, stupa induk.
// Semua ukuran meter sebelum SKALA. Setiap balok punya alas; tidak ada bagian yang menggantung.
import * as T from './lib/three.module.js';
import { Tukang, acak, TAU } from './util.js';
import { batu } from './bahan.js';
export const SKALA = .72, ALAS = 1.5;
const H = [39.5, 33, 28.9, 24.8, 20.7, 16.6], Y = [0, 1.5, 4.9, 7.5, 10.1, 12.7, 15.3];   // tembok t: Y[t]..Y[t+1] pada setengah-lebar H[t]
const LT = 2.9;  // lebar tangga
export const UK = { depanAlas: H[0] * SKALA, dindingRelief: H[1] * SKALA, lantai: ALAS * SKALA, puncak: Y[6] * SKALA };

function denah(h) { // poligon bujur sangkar dengan dua lekukan tiap sudut, seperti denah aslinya
  const p = 1.5, a = h * .46, b = h * .74, s = [[-(h - 2 * p), h - 2 * p], [-b, h - 2 * p], [-b, h - p], [-a, h - p], [-a, h], [a, h], [a, h - p], [b, h - p], [b, h - 2 * p]], o = [];
  for (let k = 0; k < 4; k++) for (let [x, z] of s) { for (let i = 0; i < k; i++) [x, z] = [z, -x]; o.push([x, z]); } return o;
}
const sisi = P => P.map((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, n: [-d[1], d[0]] }; });
function lebar(P, o) { const S = sisi(P); return P.map((v, i) => { const e = S[(i + P.length - 1) % P.length], f = S[i]; return [v[0] + o * (e.n[0] + f.n[0]), v[1] + o * (e.n[1] + f.n[1])]; }); }
function pita(g, P, y0, y1, ao0 = 1, ao1 = 1) { for (const { a, b, d, n } of sisi(P)) { const u = v => v[0] * d[0] + v[1] * d[1], q = (v, y) => [v[0], y, v[1]]; g.quad(q(a, y0), q(b, y0), q(b, y1), q(a, y1), [n[0], 0, n[1]], [[u(a), y0], [u(b), y0], [u(b), y1], [u(a), y1]], [ao0, ao0, ao1, ao1]); } }
function tutup(g, P, y, k = 1) { const v = P.map(p => new T.Vector2(p[0], p[1])); for (const f of T.ShapeUtils.triangulateShape(v, [])) { const q = [f[0], f[2], f[1]].map(i => P[i]); const kr = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (kr > 0) q.reverse(); g.tri(...q.map(p => [p[0], y, p[1]]), [[0, 1, 0], [0, 1, 0], [0, 1, 0]], q.map(p => [p[0], -p[1]]), [k, k, k]); } }
// pelipit = moulding menonjol: sisi tegak + bibir atas
function pelipit(g, P, y0, y1, o, ao = 1) { const Q = lebar(P, o); pita(g, Q, y0, y1, ao, ao); tutup(g, Q, y1); const S = sisi(P), R = sisi(Q); S.forEach((s, i) => { const r = R[i]; g.quad([s.a[0], y0, s.a[1]], [s.b[0], y0, s.b[1]], [r.b[0], y0, r.b[1]], [r.a[0], y0, r.a[1]], [0, -1, 0], [[0, 0], [s.L, 0], [s.L, o], [0, o]], [.4, .4, .4, .4]); }); }

function stupika(g, x, y, z, s) { g.bubut([[.5, 0], [.5, .12], [.42, .16], [.46, .22], [.44, .5], [.3, .72], [.12, .82], [.13, .92], [.06, .96], [.045, 1.4], [0, 1.46]].map(p => [p[0] * s, p[1] * s]), 10, x, y, z, { ao: j => j < 2 ? .7 : 1 }); }
function arca(g, y = 0, s = 1) { // Buddha duduk bersila, sederhana
  const B = (x, v, z, a, b, c, m = 8, n = 5) => g.bola(x * s, y + v * s, z * s, a * s, b * s, c * s, m, n);
  B(0, .10, .02, .40, .12, .28); B(-.2, .16, .14, .2, .09, .13); B(.2, .16, .14, .2, .09, .13); B(0, .44, -.02, .2, .3, .14); B(0, .60, -.02, .25, .12, .13); B(-.24, .42, .02, .07, .2, .08); B(.24, .42, .02, .07, .2, .08); B(0, .24, .17, .16, .06, .08); B(0, .84, 0, .125, .155, .13); B(0, 1.0, 0, .06, .06, .06);
}

// Stupa lonceng dengan lubang wajik BETULAN: tiap sel dilubangi dan diberi tebal dinding.
function stupaBerlubang() {
  const g = new Tukang(), K = 16, B = 4, tebal = .13, R = v => .96 * (1 - .10 * v - .16 * v * v * v), Yv = v => .42 + v * 1.12;
  g.bubut([[1.12, 0], [1.12, .14], [1.0, .16], [1.08, .24], [1.02, .32], [.97, .34], [.97, .42]], 24, 0, 0, 0, { ao: j => j < 1 ? .55 : .95 });
  const P = (u, v, t = 0) => { const a = u / K * TAU, r = R(v) - t; return [r * Math.sin(a), Yv(v), r * Math.cos(a)]; }, N = (u, k = 1) => { const a = u / K * TAU; return [Math.sin(a) * k, .12 * k, Math.cos(a) * k]; }, Q = (u, v) => [u * .37, v * 1.12];
  for (let b = 0; b < B; b++) for (let k = 0; k < K; k++) {
    const o = (b % 2) * .5, u0 = k + o, u1 = u0 + 1, v0 = b / B, v1 = (b + 1) / B, um = u0 + .5, vm = (v0 + v1) / 2, w = .345, h = .39 / B, s = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], d = [[um, vm - h], [um + w, vm], [um, vm + h], [um - w, vm]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, T3 = (a, b, c) => { g.tri(P(...a), P(...b), P(...c), [N(a[0]), N(b[0]), N(c[0])], [Q(...a), Q(...b), Q(...c)]); g.tri(P(...c, tebal), P(...b, tebal), P(...a, tebal), [N(c[0], -1), N(b[0], -1), N(a[0], -1)], [Q(...c), Q(...b), Q(...a)], [.35, .35, .35]); };
      T3(s[i], s[j], d[i]); T3(s[j], d[j], d[i]);
      const a = d[i], c = d[j], m = [um - (a[0] + c[0]) / 2, vm - (a[1] + c[1]) / 2], an = um / K * TAU, l = Math.hypot(m[0], m[1] * 3) || 1, n = [Math.cos(an) * m[0] / l, m[1] * 3 / l, -Math.sin(an) * m[0] / l];
      g.quad(P(...a), P(...c), P(...c, tebal), P(...a, tebal), n, [Q(...a), Q(...c), [c[0] * .37, c[1] + .1], [a[0] * .37, a[1] + .1]], [.85, .85, .45, .45]);
    }
  }
  const y = Yv(1), r = R(1); g.bubut([[r, 0], [r * .97, .1], [r * .8, .27], [r * .52, .4], [.3, .46], [.3, .5], [.34, .5], [.34, .72], [.2, .74], [.17, .8], [.15, 1.35], [.09, 1.5], [0, 1.52]], 20, 0, y, 0);
  arca(g, .42, .82); return g.jadi();
}
function relungArca() { // relung di pagar langkan berisi arca, dimahkotai stupika
  const g = new Tukang(), w = .78; g.kotak(-w, w, 0, .2, -.36, .36); g.kotak(-w, -.46, .2, 1.4, -.34, .34, { ao: .85 }); g.kotak(.46, w, .2, 1.4, -.34, .34, { ao: .85 }); g.kotak(-.46, .46, .2, 1.4, -.34, -.2, { ao: .55, atas: .6 });
  g.kotak(-.86, .86, 1.4, 1.58, -.42, .42, { ao: .9, bawah: true }); g.kotak(-.66, .66, 1.58, 1.76, -.34, .34, { ao: .8 }); g.kotak(-.46, .46, 1.76, 1.9, -.28, .28, { ao: .8 }); stupika(g, 0, 1.9, 0, .62);
  arca(g, .2, .98); return g.jadi();
}

function tangga(g, h, y0, y1, w = LT) { // anak tangga pejal sampai lantai + pipi bertingkat rata + tiang kaki
  const n = Math.round((y1 - y0) / .26), nk = (y1 - y0) / n, inj = .25, z = i => h + (n - i) * inj;
  for (let i = 0; i < n; i++) g.kotak(-w / 2, w / 2, y0, y0 + (i + 1) * nk, z(i + 1), z(i), { du: i * .37, dv: i * .11, ao: .72, atas: 1.25 });
  for (const s of [-1, 1]) {
    const a = s * (w / 2 + .3);
    for (let i = 0; i < n; i += 2) { const t = y0 + Math.min(i + 2, n) * nk + .5, z1 = z(i), z0 = z(Math.min(i + 2, n)); g.kotak(a - .3, a + .3, y0, t, z0, z1, { ao: .55 }); g.kotak(a - .36, a + .36, t, t + .11, z0, z1 + .04, { ao: .95 }); }
    const zp = z(0); g.kotak(a - .42, a + .42, y0, y0 + 1.15, zp, zp + .84); g.kotak(a - .5, a + .5, y0 + 1.15, y0 + 1.3, zp - .04, zp + .92, { ao: .95 }); stupika(g, a, y0 + 1.3, zp + .44, .8);
  }
  return z(0) + .9;
}
function gerbang(g, h, y) { // gapura di bukaan langkan: dua tiang, ambang, atap bersusun (corbel) yang saling tumpu
  const a = LT / 2 + .1, z0 = h - .75, z1 = h + .02; for (const s of [-1, 1]) { const x = [s * a, s * (a + .75)].sort((p, q) => p - q); g.kotak(x[0], x[1], y, y + 2.7, z0, z1); g.kotak(x[0] - .06, x[1] + .06, y, y + .35, z0 - .06, z1 + .06); }
  g.kotak(-a - .85, a + .85, y + 2.7, y + 3.05, z0 - .08, z1 + .08, { ao: .9, bawah: true }); g.kotak(-a - .5, a + .5, y + 3.05, y + 3.45, z0, z1, { ao: .85 }); g.kotak(-a, a, y + 3.45, y + 3.8, z0 + .06, z1 - .06, { ao: .85 }); g.kotak(-.8, .8, y + 3.8, y + 4.12, z0 + .1, z1 - .1, { ao: .85 });
  for (const x of [-a - .1, 0, a + .1]) stupika(g, x, x ? y + 3.45 : y + 4.12, (z0 + z1) / 2, x ? .5 : .75);
}

export function buatCandi(adegan, tex) {
  const G = new T.Group(); G.scale.setScalar(SKALA); adegan.add(G); const g = new Tukang(), rl = new Tukang(), R = acak(4), relung = [];
  // alas + profil pelipit
  let P = denah(H[0]); pita(g, P, 0, .5, .45, .9); pita(g, P, .5, ALAS); pelipit(g, P, 0, .42, .35, .75); pelipit(g, P, ALAS - .3, ALAS, .22); tutup(g, lebar(P, .22), ALAS);
  for (let t = 1; t <= 5; t++) {
    const y0 = Y[t], y1 = Y[t + 1], h = y1 - y0; P = denah(H[t]); pita(g, P, y0, y0 + .5, .5, .85); pita(g, P, y0 + .5, y1, .7, .84);
    pelipit(g, P, y0, y0 + .32, .3, .9); pelipit(g, P, y0 + .32, y0 + .46, .18, 1.1); pelipit(g, P, y1 - .5, y1 - .36, .14, .85); pelipit(g, P, y1 - .3, y1, .32, 1.28); tutup(g, lebar(P, .32), y1);
    const ya = y0 + .62, yb = y1 - .62;
    for (const e of sisi(P)) {
      const at = (s, o) => [e.a[0] + e.d[0] * s + e.n[0] * o, e.a[1] + e.d[1] * s + e.n[1] * o], rot = Math.atan2(e.n[0], e.n[1]);
      const blok = (s0, s1, v0, v1, o0, o1, op) => { const c = Math.cos(-rot), k = Math.sin(-rot), l = (p) => [c * p[0] + k * p[1], -k * p[0] + c * p[1]]; const a = l(at(s0, o0)), b = l(at(s1, o1)); g.putar(rot); g.kotak(Math.min(a[0], b[0]), Math.max(a[0], b[0]), v0, v1, Math.min(a[1], b[1]), Math.max(a[1], b[1]), op); g.putar(0); };
      if (e.L > 2) { // panel relief di antara pilaster
        const n = Math.max(1, Math.round(e.L / (h > 3 ? 2.7 : 2.4))), w = e.L / n;
        for (let i = 0; i < n; i++) { const s0 = i * w + .17, s1 = (i + 1) * w - .17, id = t === 1 && e.n[1] > .9 ? (i * 3 + 1) % 8 : R() * 8 | 0, u0 = (id % 4) / 4 + .004, v0 = 1 - ((id >> 2) + 1) / 2 + .006, a = at(s0, .035), b = at(s1, .035); rl.quad([a[0], ya, a[1]], [b[0], ya, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]], [e.n[0], 0, e.n[1]], [[u0, v0], [u0 + .242, v0], [u0 + .242, v0 + .488], [u0, v0 + .488]]); }
        for (let i = 0; i <= n; i++) { const s = Math.min(e.L - .16, Math.max(.16, i * w)); blok(s - .16, s + .16, y0 + .46, y1 - .5, -.05, .13, { ao: .75 }); blok(s - .22, s + .22, y1 - .66, y1 - .5, -.05, .19, { ao: .9, bawah: true }); }
        blok(0, e.L, ya - .1, ya, -.05, .1, { ao: .8 }); blok(0, e.L, yb, yb + .1, -.05, .1, { ao: .8, bawah: true });
      }
      const gigi = Math.floor(e.L / .62); for (let i = 0; i < gigi; i++) { const s = (i + .5) / gigi * e.L; blok(s - .14, s + .14, y1 - .36, y1 - .3 + .001, 0, .27, { ao: .7, bawah: true }); }
      // langkan di atas tembok, dengan bukaan selebar tangga di tengah tiap sisi
      const bagi = e.L > H[t] * .8 ? [[0, e.L / 2 - LT / 2 - .1], [e.L / 2 + LT / 2 + .1, e.L]] : [[0, e.L]];
      for (const [s0, s1] of bagi) {
        if (s1 - s0 < .9) { blok(s0, s1, y1, y1 + .95, -.62, .02, {}); blok(s0, s1, y1 + .95, y1 + 1.1, -.7, .1, { ao: .95 }); continue; }
        blok(s0, s1, y1, y1 + .95, -.6, 0, { ao: .6 }); blok(s0, s1, y1 + .95, y1 + 1.1, -.68, .09, { ao: 1.25, atas: 1.2 });
        const m = Math.max(1, Math.round((s1 - s0) / 3.1)); for (let i = 0; i < m; i++) { const s = s0 + (i + .5) / m * (s1 - s0), q = at(s, -.28); if (t < 5) { relung.push([q[0], y1 + 1.1, q[1], rot]); blok(s - .62, s + .62, y1, y1 + .95, -.1, .10, { ao: .7 }); } else { g.putar(0); stupika(g, q[0], y1 + 1.1, q[1], .6); } }
        for (let i = 1; i < m; i++) { const q = at(s0 + i / m * (s1 - s0), -.3); stupika(g, q[0], y1 + 1.1, q[1], .42); }
      }
    }
  }
  // tangga lurus ke empat arah, menerus dari tanah ke teras bundar
  for (let k = 0; k < 4; k++) { g.putar(k * Math.PI / 2); for (let t = 0; t <= 5; t++) tangga(g, H[t] + (t ? .0 : .0), Y[t], Y[t + 1], t ? LT : LT + 1.6); for (let t = 1; t <= 5; t++) gerbang(g, H[t], Y[t + 1]); }
  g.putar(0);
  // teras bundar + stupa
  const cin = [[13.6, 1.0], [10.4, 1.0], [7.3, 1.0]], tempat = []; let y = Y[6];
  cin.forEach(([r, t], i) => { g.bubut([[r + .3, 0], [r + .3, .24], [r + .1, .28], [r + .1, .72], [r + .28, .76], [r + .28, t], [0, t]], 96, 0, y, 0, { ao: j => j < 1 ? .5 : 1 }); y += t; const n = [32, 24, 16][i], q = [12.25, 9.05, 5.95][i]; for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU; tempat.push([Math.sin(a) * q, y, Math.cos(a) * q, a]); } });
  for (let k = 0; k < 4; k++) { g.putar(k * Math.PI / 2); let v = Y[6]; for (const [r] of cin) { for (let i = 0; i < 4; i++) g.kotak(-.95, .95, v, v + (i + 1) * .25, r - .3, r + .28 + (4 - i) * .3, { ao: .6 }); v += 1; } } g.putar(0);
  // stupa induk: lapik teratai, genta besar, harmika, puncak bertingkat
  g.bubut([[4.5, 0], [4.5, .35], [4.2, .42], [4.35, .7], [4.35, .95], [4.0, 1.0], [4.2, 1.3], [4.05, 1.6], [3.75, 1.65], [3.75, 1.95], [3.85, 2.0], [3.82, 2.9], [3.66, 3.9], [3.62, 3.9], [3.7, 4.0], [3.7, 4.35], [3.55, 4.42], [3.25, 5.3], [2.7, 6.1], [1.9, 6.75], [1.25, 7.0], [1.25, 7.12], [1.45, 7.12], [1.45, 8.1], [1.15, 8.15], [1.0, 8.3], [1.05, 8.6], [.85, 8.7], [.88, 9.0], [.7, 9.1], [.72, 9.4], [.55, 9.5], [.4, 11.2], [.22, 11.9], [0, 12]], 64, 0, y, 0, { ao: j => [1, 6, 9].includes(j) ? .7 : 1 });

  const mb = batu(tex.batu), mr = batu(tex.relief, { uv: 1, normal: 1.7, lumut: .3 }), ms = batu(tex.batu, { uv: .34, lumut: .8 });
  // sisi belakang dipisah: kamera di darat tidak pernah melihatnya, jadi dimatikan agar render ±2x lebih cepat
  const belakang = [], pecah = geo => { const p = geo.attributes.position, I = geo.index.array, d = [], z = []; for (let i = 0; i < I.length; i += 3) ((p.getZ(I[i]) + p.getZ(I[i + 1]) + p.getZ(I[i + 2]) < -12) ? z : d).push(I[i], I[i + 1], I[i + 2]); return [d, z].map(L => { const peta = new Map(), g2 = new T.BufferGeometry(), idx = L.map(v => { if (!peta.has(v)) peta.set(v, peta.size); return peta.get(v); }); for (const n of ['position', 'normal', 'uv', 'color']) { const q = geo.attributes[n], u = q.itemSize, A = new Float32Array(peta.size * u); for (const [v, k] of peta) for (let j = 0; j < u; j++) A[k * u + j] = q.array[v * u + j]; g2.setAttribute(n, new T.BufferAttribute(A, u)); } g2.setIndex(idx); return g2; }); };
  const tambah = (geo, m, bayang = true) => pecah(geo).forEach((q, i) => { const o = new T.Mesh(q, m); o.castShadow = bayang; o.receiveShadow = true; G.add(o); if (i) belakang.push(o); }); tambah(g.jadi(), mb); tambah(rl.jadi(), mr, false);
  const banyak = (geo, m, L) => [L.filter(q => q[2] >= -4), L.filter(q => q[2] < -4)].forEach((A, i) => { const o = new T.InstancedMesh(geo, m, A.length), d = new T.Object3D(); A.forEach(([x, v, z, r], j) => { d.position.set(x, v, z); d.rotation.y = r; d.updateMatrix(); o.setMatrixAt(j, d.matrix); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); if (i) belakang.push(o); });
  banyak(stupaBerlubang(), ms, tempat); banyak(relungArca(), mb, relung); G.userData.atur = tinggiKamera => belakang.forEach(o => { o.visible = tinggiKamera > 10.5; });
  return G;
}
