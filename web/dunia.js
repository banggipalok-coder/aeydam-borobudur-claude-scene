// dunia.js — tanah, sawah petak, gunung, bukit, pohon berlapis, kelapa, rumput helai, plaza, umbul-umbul.
import * as T from './lib/three.module.js';
import { Tukang, acak, fbm, noise, bubung, klem, campur, halus, TAU } from './util.js';
import { batu, dedaunan, rumputBahan, U } from './bahan.js';
import { UK } from './candi.js';
export const PLAZA = { x: 3.9, z0: 27, z1: 50.4, y: .10 };

export function tinggiTanah(x, z) {
  const r = Math.hypot(x, z), jauh = halus(95, 330, r); let y = jauh * (fbm(x / 170 + 9, z / 170, 4) - .42) * 34;
  y += halus(260, 620, Math.abs(x) + z * .15) * (fbm(x / 210, z / 210 + 4, 5)) * 120 * halus(-900, -100, z);   // perbukitan samping
  return Math.max(y, -5 * jauh) + (r < 95 ? 0 : 0);
}
export function bahanTanah(tex, bukit = false) { // bukit=true: dipakai gundukan yang bisa naik-turun lewat U.bukit
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.uN = U.derau; s.uniforms.uK = U.bukit; s.uniforms.uAbu = U.abu; s.uniforms.uD = { value: tex.detail };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;' + (bukit ? ' transformed.y = mix(-1.6, position.y, uK);' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D uN, uD; uniform float uAbu; vec3 lin(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; } float hh(vec2 p){ p=fract(p*vec2(.1031,.1137)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }`)
      .replace('#include <color_fragment>', `{
        vec2 P = vW.xz; float a = texture2D(uN,P*.011).r, b = texture2D(uN,P*.05).g, dt = texture2D(uD,P*.23).r, d2 = texture2D(uD,P*.031).r;
        // halaman rumput: gradasi halus hijau segar -> hijau tua, tanah tipis di beberapa tempat
        vec3 r = mix(lin(vec3(.20,.37,.075)), lin(vec3(.44,.58,.12)), smoothstep(.3,.68,a*.6+b*.4)); r = mix(r, lin(vec3(.55,.44,.27)), smoothstep(.60,.74,b*.55+dt*.35+a*.12)*.55); float jl = ${bukit ? '0.' : '(1.-smoothstep(1.75,2.35, abs(P.y-60.2)+(b-.5)*.9))*(1.-smoothstep(60.,75.,abs(P.x)))'}; r = mix(r, mix(lin(vec3(.60,.46,.29)), lin(vec3(.72,.58,.38)), a), jl);${bukit ? ' r = mix(r, lin(vec3(.47,.36,.21)), smoothstep(.5,.72, texture2D(uN,P*.034).g)*.7);' : ''} r *= .62+.76*dt;
        // sawah: kisi dilengkungkan mengikuti kontur, warna tiap petak acak, pematang gelap, sebagian tergenang
        vec2 w = P + 46.*(vec2(texture2D(uN,P*.0016).r, texture2D(uN,P*.0016+.4).r)-.5) + vW.y*vec2(.9,1.7); vec2 sk = vec2(1./30.,1./15.); vec2 q = w*sk; q.x += .5*mod(floor(q.y),2.) + .35*hh(vec2(floor(q.y),3.)); vec2 id = floor(q), f = fract(q); float h = hh(id), h2 = hh(id+7.7);
        vec3 s1 = lin(vec3(.40,.60,.13)), s2 = lin(vec3(.62,.72,.20)), s3 = lin(vec3(.80,.70,.28)), s4 = lin(vec3(.26,.47,.12)); vec3 s = h<.32 ? s1 : h<.55 ? s4 : h<.78 ? s2 : s3; s *= .86+.3*h2;
        float dist = length(vW-cameraPosition); float barisP = sin((h2>.5?f.x*30.:f.y*15.)*4.2); s *= 1.+.16*barisP*(1.-smoothstep(40.,190.,dist)); s *= .75+.5*d2;
        float air = step(.86,h2)*step(.32,h); s = mix(s, mix(lin(vec3(.46,.60,.72)), lin(vec3(.34,.42,.30)), .35+.4*b), air);
        vec2 e = min(f,1.-f)/sk; float pm = 1.-smoothstep(.45,.9+dist*.0022, min(e.x,e.y)); s = mix(s, lin(vec3(.21,.33,.10)), pm*.85);
        float jr = length(P*vec2(1.,.93)), k = smoothstep(82.,92., jr + (b-.5)*16.); vec3 c = mix(r, s, k);
        // lereng bukit & hutan jauh
        float hutan = smoothstep(9.,24., vW.y + (a-.5)*22.); c = mix(c, mix(lin(vec3(.13,.27,.10)), lin(vec3(.30,.43,.15)), b)*(.6+.8*d2), hutan*k);
        diffuseColor.rgb = mix(c, vec3(.27,.26,.25)*(.6+.8*dt), uAbu*(1.-smoothstep(120.,420.,length(P)))*.6); }`);
  };
  m.customProgramCacheKey = () => 'tanah' + bukit; return m;
}
function buatTanah(adegan, tex) {
  const cin = 150, seg = 192, p = [], n = [], idx = [];
  for (let i = 0; i <= cin; i++) { const r = 1500 * Math.pow(i / cin, 2.3); for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, e = 1.5 + r * .012; p.push(x, tinggiTanah(x, z), z); const v = new T.Vector3(tinggiTanah(x - e, z) - tinggiTanah(x + e, z), 2 * e, tinggiTanah(x, z - e) - tinggiTanah(x, z + e)).normalize(); n.push(v.x, v.y, v.z); if (i < cin && k < seg) { const q = i * (seg + 1) + k; idx.push(q, q + seg + 1, q + seg + 2, q, q + seg + 2, q + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx);
  const o = new T.Mesh(g, bahanTanah(tex)); o.receiveShadow = true; adegan.add(o);
}

// ---- Gundukan yang mengubur candi: profil dibuat sedikit di atas tiap teras, hanya ujung stupa induk yang mengintip ----
const PROFIL = [[0, 20.4], [3, 19.8], [4.6, 18.2], [9, 16.1], [12, 14.6], [15, 13.4], [18, 11.6], [21, 9.9], [24, 7.8], [28.4, 4.0], [31, 2.6], [34.5, .9], [38, -.35], [60, -.4]];
export function tinggiBukit(x, z) { const r = Math.cbrt(Math.abs(x) ** 3 + Math.abs(z) ** 3) + (noise(x / 5 + 8, z / 5) - .5) * 1.1 * halus(26, 34, Math.hypot(x, z)); let i = 0; while (i < PROFIL.length - 2 && r > PROFIL[i + 1][0]) i++; const [a, b] = [PROFIL[i], PROFIL[i + 1]], k = klem((r - a[0]) / (b[0] - a[0])); return campur(a[1], b[1], k) + (fbm(x / 7, z / 7 + 3, 4) * 1.9 + fbm(x / 1.8, z / 1.8, 2) * .35) * halus(37, 24, r) * halus(0, 4, r + .8); }
function buatBukit(adegan, tex, B) {
  const G = new T.Group(); adegan.add(G); const N = 180, L = 41, p = [], n = [], idx = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * L, z = (j / N * 2 - 1) * L, e = .3; p.push(x, tinggiBukit(x, z), z); const v = new T.Vector3(tinggiBukit(x - e, z) - tinggiBukit(x + e, z), 2 * e, tinggiBukit(x, z - e) - tinggiBukit(x, z + e)).normalize(); n.push(v.x, v.y, v.z); if (i < N && j < N) { const k = j * (N + 1) + i; idx.push(k, k + N + 1, k + N + 2, k, k + N + 2, k + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx); const m = new T.Mesh(g, bahanTanah(tex, true)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m);
  const R = acak(303), T1 = [[], [], [], []], ada = []; let coba = 0; while (ada.length < 150 && coba++ < 6000) { const a = R() * TAU, r = 4.5 + Math.sqrt(R()) * 29, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 29 && Math.abs(x) < 7) continue; if (z < -14 && R() < .6) continue; if (ada.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.5)) continue; ada.push([x, z]); const jn = R() < .42 ? 0 : R() < .75 ? 1 : 2; T1[jn].push([x, z, jn === 2 ? .62 + R() * .25 : .42 + R() * .32, R() * TAU, R() * .55]); }
  for (let i = 0; i < 420; i++) { const a = R() * TAU, r = 3.2 + Math.sqrt(R()) * 32, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 30 && Math.abs(x) < 4) continue; if (z > -12) T1[3].push([x, z, .5 + R() * .9, R() * TAU, R() * .6]); }
  const perbarui = [], d = new T.Object3D(), c = new T.Color(); T1.forEach((L, jn) => B.jenis[jn].forEach(([geo, mat]) => { const o = new T.InstancedMesh(geo, mat, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; L.forEach((q, i) => { const v = .86 + ((i * 37) % 17) / 17 * .3; o.setColorAt(i, c.setRGB(v * 1.03, v, v * .9)); }); G.add(o); perbarui.push([o, L, jn]); }));
  let lama = -1; return { G, set: (K, tebang = 0) => { G.visible = K > .002; U.bukit.value = K; const kunci = K + tebang * 10; if (!G.visible || Math.abs(kunci - lama) < 1e-4) return; lama = kunci; for (const [o, L, jn] of perbarui) { L.forEach(([x, z, s, r, tunda], i) => { let k = klem((K - tunda * .75) / .25); k = k >= 1 ? 1 : k <= 0 ? 0 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2; if (z > 14) k *= 1 - tebang; d.position.set(x, campur(-1.6, tinggiBukit(x, z), K) - (jn === 3 ? .12 : .32), z); d.rotation.set(0, r, 0); d.scale.setScalar(Math.max(.0001, s * k)); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; } } };
}

// Gunung berapi: profil cekung, alur lahar radial bercabang, hutan di kaki -> abu di puncak.
function buatGunung(adegan, tex, { x, z, R, tinggi, seed, kawah = .072, kabur = 1 }) {
  const N = 300, p = [], c = [], idx = [], H = new Float32Array((N + 1) ** 2), at = (i, j) => H[klem(j, 0, N) * (N + 1) + klem(i, 0, N)];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * 1.05, v = (j / N * 2 - 1) * 1.05, r = Math.hypot(u, v), a = Math.atan2(v, u); const dr = r + (fbm(u * 3 + seed, v * 3, 4) - .5) * .13; let h = Math.exp(-Math.sqrt(dr * dr + .0032) * 3.7) * 1.2 - .024; const lekuk = bubung(a * 4.2 + fbm(u * 4, v * 4 + seed, 3) * 1.8 + seed, r * 2.2 + seed, 5); h += (lekuk - .55) * .26 * Math.min(1, r * 5) * Math.exp(-r * 2.6); h += (fbm(u * 26 + seed, v * 26, 4) - .5) * .035 * halus(.02, .2, r); if (r < kawah) h -= (1 - r / kawah) * .06 + (u > 0 ? .012 : 0); H[j * (N + 1) + i] = h * halus(1.06, .8, r) - .02 * halus(.8, 1.05, r); }
  const lin = h => { const k = new T.Color(h); return [k.r, k.g, k.b]; }, hut = lin('#2f5426'), hij = lin('#6c8738'), btu = lin('#7d6a55'), abu = lin('#a39a90'), s = 2.1 * R / N;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const h = at(i, j); p.push((i / N * 2 - 1) * 1.05 * R, h * tinggi, (j / N * 2 - 1) * 1.05 * R); const nx = (at(i - 1, j) - at(i + 1, j)) * tinggi, nz = (at(i, j - 1) - at(i, j + 1)) * tinggi, cur = 1 - 2 * s / Math.hypot(nx, nz, 2 * s), cek = klem((at(i - 2, j) + at(i + 2, j) + at(i, j - 2) + at(i, j + 2) - 4 * h) * 26, -.5, .8), n = fbm(i / 9, j / 9 + seed, 4); const t = h + (n - .5) * .22; let q = [0, 1, 2].map(k => campur(hut[k], hij[k], klem(n * 1.5 - .3 - cek * .8))); const kb = halus(.34, .62, t + cur * .25); q = q.map((v, k) => campur(v, campur(btu[k], abu[k], halus(.55, .85, t)), kb) * (1 - cek * .55)); c.push(...q); if (i < N && j < N) { const k = j * (N + 1) + i; idx.push(k, k + N + 1, k + N + 2, k, k + N + 2, k + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.MeshLambertMaterial({ vertexColors: true }); const o = new T.Mesh(g, m); o.position.set(x, -4, z); adegan.add(o); return { x, y: -4 + tinggi * (1.036 - .06), z, r: R * kawah };
}

// ---- Pohon: batang bercabang + rumpun daun; tiap rumpun gelap di dalam/bawah, terang di luar/atas ----
export function dahan(g, a, b, r0, r1, lk = .12, R, seg = 9, n = 6) { // tabung melengkung dari a ke b
  const A = new T.Vector3(...a), B = new T.Vector3(...b), M = A.clone().lerp(B, .5); const L = A.distanceTo(B); M.x += (R() - .5) * L * lk * 2; M.z += (R() - .5) * L * lk * 2; M.y += L * lk * .5; if (A.distanceTo(B) > 0 && lk === 0) M.copy(A).lerp(B, .5); const kv = new T.QuadraticBezierCurve3(A, M, B), F = kv.computeFrenetFrames(n), Q = [];
  for (let i = 0; i <= n; i++) { const t = i / n, c = kv.getPoint(t), r = campur(r0, r1, t); Q.push([...Array(seg + 1)].map((_, k) => { const f = k / seg * TAU, d = F.normals[i].clone().multiplyScalar(Math.cos(f)).addScaledVector(F.binormals[i], Math.sin(f)); return [[c.x + d.x * r, c.y + d.y * r, c.z + d.z * r], [d.x, d.y, d.z], [k / seg * 2, t * L * .32]]; })); }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const q = [Q[i][k], Q[i][k + 1], Q[i + 1][k + 1], Q[i + 1][k]]; g.quad(...q.map(v => v[0]), q.map(v => v[1]), q.map(v => v[2]), [1, 1, 1, 1]); } return kv;
}
function rumpun(g, c, r, pusat, n, uk, R, rTajuk) { // kartu daun di kulit bola; normal = arah keluar rumpun + tajuk
  for (let i = 0; i < n; i++) {
    const f = Math.acos(1 - 2 * (i + .5) / n), a = i * 2.39996 + R() * .6, d = new T.Vector3(Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)), k = r * (.62 + R() * .42), p = new T.Vector3(c[0] + d.x * k, c[1] + d.y * k * .78, c[2] + d.z * k); const N = p.clone().sub(new T.Vector3(...pusat)).normalize().multiplyScalar(.55).addScaledVector(d, .8); N.y += .22; N.normalize();
    const x = new T.Vector3(R() - .5, R() - .5, R() - .5).cross(d).normalize(), y = x.clone().cross(d).addScaledVector(d, (R() - .5) * .9).normalize(), s = uk * (.75 + R() * .5) * .5; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.x + x.x * u * s + y.x * v * s, p.y + x.y * u * s + y.y * v * s, p.z + x.z * u * s + y.z * v * s]);
    const dl = klem(p.distanceTo(new T.Vector3(...pusat)) / rTajuk), ao = klem(.42 + .4 * dl * dl + .22 * (d.y * .5 + .5)) * (.85 + R() * .3); g.quad(...q, [N.x, N.y, N.z], [[0, 0], [1, 0], [1, 1], [0, 1]], [ao, ao, ao, ao]);
  }
}
function bentukPohon(seed, { t = 9, rT = 4.6, nR = 22, nD = 36, uk = 1.5, cabang = 7, rB = .42 } = {}) {
  const R = acak(seed), k = new Tukang(), d = new Tukang(), yb = t * .42, pusat = [0, t * .78, 0];
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(); dahan(k, [Math.cos(a) * rB * 2.1, -.25, Math.sin(a) * rB * 2.1], [Math.cos(a) * rB * .3, 1.5, Math.sin(a) * rB * .3], rB * .34, rB * .5, .1, R, 6, 3); }
  dahan(k, [0, -.3, 0], [(R() - .5) * .8, yb, (R() - .5) * .8], rB, rB * .72, .06, R, 12); const ujung = [];
  for (let i = 0; i < cabang; i++) { const a = i / cabang * TAU + R() * .6, y0 = yb * (.78 + .22 * R()), L = rT * (.62 + R() * .3), e = [Math.cos(a) * L, yb + (t - yb) * (.25 + R() * .55), Math.sin(a) * L]; const kv = dahan(k, [0, y0, 0], e, rB * .5, rB * .14, .16, R, 8); ujung.push(e); for (let j = 0; j < 2; j++) { const q = kv.getPoint(.45 + j * .25), b = a + (j ? 1 : -1) * (.6 + R() * .4), f = [q.x + Math.cos(b) * L * .5, q.y + 1 + R() * 1.4, q.z + Math.sin(b) * L * .5]; dahan(k, [q.x, q.y, q.z], f, rB * .22, rB * .07, .14, R, 6, 4); ujung.push(f); } }
  dahan(k, [0, yb * .9, 0], [R() - .5, t * .95, R() - .5], rB * .6, rB * .12, .08, R, 8); ujung.push([0, t, 0]);
  while (ujung.length < nR) { const a = R() * TAU, r = Math.sqrt(R()) * rT * .85; ujung.push([Math.cos(a) * r, t * (.72 + R() * .36) - r * .16, Math.sin(a) * r]); }
  ujung.slice(0, nR).forEach(e => rumpun(d, e, rT * (.27 + R() * .13), pusat, nD, uk, R, rT * 1.02)); return [k.jadi(), d.jadi()];
}
function bentukKelapa(seed) {
  const R = acak(seed), k = new Tukang(), d = new Tukang(), t = 10 + R() * 2.5, cx = 1.3 + R(); const kv = dahan(k, [0, -.3, 0], [cx, t, 0], .24, .13, .10, R, 9, 12); const u = kv.getPoint(1); k.bola(u.x, u.y + .1, u.z, .28, .35, .28, 8, 5); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.bola(u.x + Math.cos(a) * .32, u.y - .16, u.z + Math.sin(a) * .32, .17, .2, .17, 7, 5); }
  const n = 19; for (let i = 0; i < n; i++) { const a = i * 2.39996, naik = 1.05 - i / n * 1.55, L = 3.5 + R() * .7, S = 9, pt = []; let x = 0, y = 0, s = naik; for (let j = 0; j <= S; j++) { pt.push([x, y]); x += Math.cos(s) * L / S; y += Math.sin(s) * L / S; s -= .20 + j * .018; } const ca = Math.cos(a), sa = Math.sin(a);
    for (const sd of [-1, 1]) for (let j = 0; j < S; j++) { const V = (q, v) => { const lb = v * .95, tr = v * -.38, px = pt[q][0], py = pt[q][1] + tr; return [u.x + ca * px - sa * sd * lb, u.y + .25 + py, u.z + sa * px + ca * sd * lb]; }; const N = [ca * .25 - sa * sd * .3, .9, sa * .25 + ca * sd * .3], a0 = .62 + .38 * j / S, a1 = .62 + .38 * (j + 1) / S; d.quad(V(j, 0), V(j + 1, 0), V(j + 1, 1), V(j, 1), N, [[j / S, .02], [(j + 1) / S, .02], [(j + 1) / S, 1], [j / S, 1]], [a0 * .8, a1 * .8, a1, a0]); } }
  return [k.jadi(), d.jadi()];
}
function semak(seed) { const R = acak(seed), d = new Tukang(); for (let i = 0; i < 5; i++) { const a = R() * TAU, r = i ? .55 : 0; rumpun(d, [Math.cos(a) * r, .42 + R() * .2, Math.sin(a) * r], .55, [0, .1, 0], 20, .75, R, 1.3); } return d.jadi(); }
function tebar(adegan, geo, mat, L, o = {}) { // >60 benda dipecah per sektor supaya yang di belakang kamera tidak ikut dihitung
  if (L.length < 60) return tebar1(adegan, geo, mat, L, o); const S = new Map(); for (const q of L) { const r = Math.hypot(q[0], q[1]), k = `${Math.floor((Math.atan2(q[0], q[1]) / TAU + .5) * (r > 80 ? 14 : 6))}|${r > 80 ? (r > 260 ? 2 : 1) : 0}`; S.has(k) || S.set(k, []); S.get(k).push(q); } let i = 0; for (const q of S.values()) tebar1(adegan, geo, mat, q, { ...o, seed: (o.seed || 1) + 100 * ++i });
}
function tebar1(adegan, geo, mat, L, { bayang = true, variasi = .16, seed = 1, terima = true } = {}) { if (!L.length) return; const R = acak(seed), o = new T.InstancedMesh(geo, mat, L.length), d = new T.Object3D(), c = new T.Color(); L.forEach(([x, z, s, r], i) => { d.position.set(x, tinggiTanah(x, z), z); d.rotation.set(0, r ?? R() * TAU, 0); d.scale.set(s, s * (.92 + R() * .16), s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); const v = 1 - variasi / 2 + R() * variasi; o.setColorAt(i, c.setRGB(v * (1 + (R() - .5) * variasi * 1.4), v, v * .92)); }); o.castShadow = bayang; o.receiveShadow = terima; o.computeBoundingSphere(); adegan.add(o); return o; }

function buatPohon(adegan, tex) {
  const R = acak(21), K = new T.MeshStandardMaterial({ map: tex.kulit.map, normalMap: tex.kulit.normalMap, normalScale: new T.Vector2(1.6, 1.6), roughness: .95, vertexColors: true }), D1 = dedaunan(tex.daunLebar), D2 = dedaunan(tex.daunGelap, { tembus: .3 }), DP = dedaunan(tex.pelepah, { angin: .13, alphaTest: .3, tembus: .5 });
  // pohon besar pembingkai (posisi dipilih supaya tidak memotong jalur kamera)
  const A = bentukPohon(5, { t: 11, rT: 5.6, nR: 30, nD: 44, uk: 1.45 }), B = bentukPohon(8, { t: 9.5, rT: 4.8, nR: 26, nD: 42, uk: 1.35, cabang: 6 });
  const depan = [[-12.5, 50, 1.0, .4]], pA = [[18, 40, 1.05, 2.1], [-24, 62, 1.1, 1.1], [27, 64, 1.1, 4], [-36, 40, 1.15, 5], [40, 30, 1.2, .2]], pB = [[15.4, 57, .95, 3], [-19, 35.5, .9, 2.4], [-32, 52, 1, 1], [34, 47, 1.05, 2], [-15.5, 70, .9, 5.1], [-44, 22, 1.1, 0], [47, 12, 1.1, 1.6]];
  const pohonDepan = [tebar1(adegan, A[0], K, depan, { variasi: .06 }), tebar1(adegan, A[1], D1, depan, { seed: 2 })];   // peneduh plaza; disembunyikan saat adegan gundukan & pemugaran agar terang
  tebar(adegan, A[0], K, pA, { variasi: .06 }); tebar(adegan, A[1], D1, pA, { seed: 2 }); tebar(adegan, B[0], K, pB, { variasi: .06 }); tebar(adegan, B[1], D2, pB, { seed: 3 });
  const kl = [[-10.6, 38, 1, 2.6], [11.4, 47.5, .95, .3], [22, 52, 1.1, 1], [-27, 45, 1.15, 3.4], [-21, 74, 1, 0], [30, 36, 1.1, 5], [-41, 33, 1.2, 2], [44, 40, 1.2, 1]], kj = [];
  const tepi = (r0, r1, n, f) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = campur(r0, r1, Math.sqrt(R())); const x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 11 && z > 0 && z < 130) continue; f(x, z, a, r); } };
  tepi(48, 84, 26, (x, z) => kl.push([x, z, .9 + R() * .5])); tepi(90, 420, 260, (x, z) => { if (noise(x / 45, z / 45) > .46) kj.push([x, z, .9 + R() * .5]); });
  const P1 = bentukKelapa(2), P2 = bentukKelapa(6); tebar(adegan, P1[0], K, kl, { variasi: .05 }); tebar(adegan, P1[1], DP, kl, { seed: 5 }); tebar(adegan, P2[0], K, kj, { bayang: false }); tebar(adegan, P2[1], DP, kj, { bayang: false, seed: 6 });
  // sabuk hutan & gerombol di antara sawah: bentuk lebih hemat
  const M1 = bentukPohon(31, { t: 8.5, rT: 4.4, nR: 20, nD: 16, uk: 2.2, cabang: 4 }), M2 = bentukPohon(37, { t: 10.5, rT: 4, nR: 20, nD: 15, uk: 2.2, cabang: 4 }), m1 = [], m2 = [], j1 = [], j2 = [];
  tepi(50, 88, 170, (x, z) => { if (Math.max(Math.abs(x), Math.abs(z)) > 44) (R() < .5 ? m1 : m2).push([x, z, .8 + R() * .55]); });
  tepi(88, 300, 900, (x, z) => { if (noise(x / 38 + 5, z / 38) > .60) (R() < .5 ? m1 : m2).push([x, z, .8 + R() * .7]); });
  const F1 = bentukPohon(41, { t: 9, rT: 5, nR: 9, nD: 9, uk: 4.4, cabang: 3 }), F2 = bentukPohon(43, { t: 11, rT: 4.6, nR: 9, nD: 9, uk: 4.2, cabang: 3 });
  tepi(260, 900, 5200, (x, z) => { if (z < 260 && noise(x / 70 + 2, z / 70) > .57 - halus(8, 40, tinggiTanah(x, z)) * .4) (R() < .5 ? j1 : j2).push([x, z, 1 + R() * .9]); });
  tebar(adegan, M1[0], K, m1, { variasi: .05 }); tebar(adegan, M1[1], D1, m1, { seed: 8, variasi: .3 }); tebar(adegan, M2[0], K, m2, { variasi: .05 }); tebar(adegan, M2[1], D2, m2, { seed: 9, variasi: .3 });
  tebar(adegan, F1[1], D1, j1, { bayang: false, terima: false, seed: 10, variasi: .3 }); tebar(adegan, F2[1], D2, j2, { bayang: false, terima: false, seed: 11, variasi: .3 });
  const SM = semak(3); const jenis = [[[M1[0], K], [M1[1], D1]], [[M2[0], K], [M2[1], D2]], [[P1[0], K], [P1[1], DP]], [[SM, D1]]];
  // semak: kaki candi, tepi plaza, kaki pohon — makin rapat di dekat benda, bukan acak rata
  const S = semak(3), S2 = semak(9), s1 = [], s2 = []; for (const [x, z] of [...pA, ...pB]) for (let i = 0; i < 5; i++) { const a = R() * TAU, r = 1.5 + R() * 1.6; const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (Math.abs(X) > PLAZA.x + 1.6) (i % 2 ? s1 : s2).push([X, Z, .55 + R() * .6]); }
  for (let i = 0; i < 90; i++) { const sd = R() < .5 ? -1 : 1; s1.push([sd * (UK.depanAlas + 1.3 + R() * 2.6), -24 + R() * 50, .5 + R() * .7]); } for (let i = 0; i < 40; i++) { const sd = R() < .5 ? -1 : 1; s2.push([sd * (8.5 + R() * 18), UK.depanAlas + .9 + R() * 1.2, .4 + R() * .5]); }
  tebar(adegan, S, D1, s1, { seed: 12, variasi: .3 }); tebar(adegan, S2, D2, s2, { seed: 13, variasi: .3 }); return { jenis, K, D1, M1, A, pohonDepan };
}

// ---- Rumput helai: rumpun 9 helai melengkung, pangkal gelap -> ujung lime. Dibagi petak agar bisa dipangkas kamera ----
function buatRumput(adegan) {
  const R = acak(55), mat = rumputBahan(), lin = h => new T.Color(h);
  const bentuk = (n, tg, lb, seg, sebar) => { const p = [], c = [], nn = [], idx = [], Q = acak(n * 7 + seg); for (let b = 0; b < n; b++) { const a = Q() * TAU, r = Math.sqrt(Q()) * sebar, ox = Math.cos(a) * r, oz = Math.sin(a) * r, h = tg * (.55 + Q() * .6), f = Q() * TAU, lk = .18 + Q() * .5, w = lb * (.7 + Q() * .6), dx = Math.cos(f), dz = Math.sin(f), b0 = p.length / 3, wr = Q(); for (let i = 0; i <= seg; i++) { const t = i / seg, W = w * (1 - t * t) * .5, l = lk * h * t * t, y = h * t * (1 - lk * .35 * t); p.push(ox + dx * l - dz * W, y, oz + dz * l + dx * W, ox + dx * l + dz * W, y, oz + dz * l - dx * W); const k = lin('#1f4a0c').lerp(lin(wr > .85 ? '#c9d24a' : wr > .4 ? '#a4d62c' : '#7fbf26'), Math.pow(t, .85) * .95 + .05); c.push(k.r, k.g, k.b, k.r, k.g, k.b); const v = new T.Vector3(dx * .25, 1, dz * .25).normalize(); nn.push(v.x, v.y, v.z, v.x, v.y, v.z); if (i < seg) { const q = b0 + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setIndex(idx); return g; };
  const dekat = bentuk(11, .46, .026, 4, .17), sedang = bentuk(8, .40, .05, 2, .26), P = 6, kotak = new Map();
  const boleh = (x, z) => { if (Math.abs(z - 60.2) < 2.15 + noise(x / 2, 4) * .35 && Math.abs(x) < 62) return false; if (Math.abs(x) < PLAZA.x + .22 && z > PLAZA.z0 - 1 && z < PLAZA.z1 + .1) return false; if (Math.max(Math.abs(x), Math.abs(z)) < UK.depanAlas + .35) return false; return !(Math.abs(x) < 3.4 && Math.abs(z) < 31.5) && !(Math.abs(z) < 3.4 && Math.abs(x) < 31.5); };
  const tanam = (x, z, g, s) => { if (!boleh(x, z)) return; const k = `${Math.floor(x / P)},${Math.floor(z / P)},${g === dekat ? 1 : 0}`; if (!kotak.has(k)) kotak.set(k, [g, []]); kotak.get(k)[1].push([x, z, s, R() * TAU, R()]); };
  const lebat = (x, z) => noise(x / 3.2 + 40, z / 3.2) * .6 + noise(x / 1.1, z / 1.1 + 9) * .4;
  for (let i = 0; i < 76000; i++) { const x = (R() * 2 - 1) * 17, z = 29 + R() * 41, l = lebat(x, z), tepi = Math.exp(-Math.max(0, Math.abs(x) - PLAZA.x) * .5) * .25; if (l + tepi > .43) tanam(x, z, dekat, (.6 + l * 1.05) * (.8 + R() * .5)); }
  for (let i = 0; i < 46000; i++) { const x = (R() * 2 - 1) * 62, z = -30 + R() * 112; if (Math.abs(x) < 17 && z > 29 && z < 70) continue; if (lebat(x, z) > .47) tanam(x, z, sedang, .7 + R() * .8); }
  const d = new T.Object3D(), c = new T.Color(); for (const [g, L] of kotak.values()) { const o = new T.InstancedMesh(g, mat, L.length); L.forEach(([x, z, s, r, w], i) => { d.position.set(x, tinggiTanah(x, z) - .02, z); d.rotation.y = r; d.scale.set(s, s, s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); const n = .78 + noise(x / 7, z / 7) * .5; o.setColorAt(i, c.setRGB(n * (.92 + w * .2), n, n * .85)); }); o.receiveShadow = true; o.computeBoundingSphere(); adegan.add(o); }
  const GB = new T.Group(); GB.visible = false; adegan.add(GB); const petak = new Map(); for (let i = 0; i < 30000; i++) { const dk = i < 9000, x = (R() * 2 - 1) * (dk ? 12 : 37), z = dk ? 29.5 + R() * 8.5 : -6 + R() * 44, y = tinggiBukit(x, z); if (y < .02 || lebat(x, z) < (dk ? .40 : .45)) continue; const k = `${Math.floor(x / 9)},${Math.floor(z / 9)},${dk}`; petak.has(k) || petak.set(k, [dk ? dekat : sedang, []]); petak.get(k)[1].push([x, y, z, .7 + R() * .7]); }
  for (const [g, L] of petak.values()) { const o = new T.InstancedMesh(g, mat, L.length); L.forEach(([x, y, z, s], i) => { d.position.set(x, y - .04, z); d.rotation.y = i * 2.4; d.scale.setScalar(s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); const n = .72 + noise(x / 5, z / 5) * .5; o.setColorAt(i, c.setRGB(n, n, n * .85)); }); o.receiveShadow = true; o.computeBoundingSphere(); GB.add(o); }
  // rumput di atas bekas plaza (hanya saat candi masih terkubur): pendek di area tokoh, tinggi di depan kamera
  const GP = [new T.Group(), new T.Group()]; GP.forEach(q => { q.visible = false; adegan.add(q); }); for (const [q, n, z0, z1, a, b] of [[0, 3400, 37.5, 47.5, .22, .42], [1, 3600, 46.5, 56, .6, 1.25]]) { const o = new T.InstancedMesh(dekat, mat, n); for (let i = 0; i < n; i++) { const x = (R() * 2 - 1) * 4.3, z = z0 + R() * (z1 - z0), s = lebat(x, z) > (q ? .34 : .46) ? a + R() * (b - a) : .0001; d.position.set(x, -.02, z); d.rotation.y = R() * TAU; d.scale.setScalar(s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); const v = .78 + noise(x / 4, z / 4) * .5; o.setColorAt(i, c.setRGB(v, v, v * .85)); } o.receiveShadow = true; o.computeBoundingSphere(); GP[q].add(o); } GB.userData.plaza = GP;
  // bunga liar kecil bertangkai di rumput
  const b = new Tukang(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.tri([0, .34, 0], [Math.cos(a) * .05, .36, Math.sin(a) * .05], [Math.cos(a + 1) * .05, .36, Math.sin(a + 1) * .05], [[0, 1, 0], [0, 1, 0], [0, 1, 0]], [[0, 0], [0, 0], [0, 0]]); } b.kotak(-.004, .004, 0, .34, -.004, .004, { ao: .4 });
  const L = []; for (let i = 0; i < 1500; i++) { const x = (R() * 2 - 1) * 20, z = 31 + R() * 44; if (boleh(x, z) && noise(x / 2.5, z / 2.5 + 77) > .62) L.push([x, z, .8 + R() * .7]); }
  tebar(adegan, b.jadi(), new T.MeshLambertMaterial({ color: '#ffd23a', side: T.DoubleSide, vertexColors: true }), L, { bayang: false, variasi: .4 }); return GB;
}

function buatPlaza(adegan, tex) {
  const g = new Tukang(), k = new Tukang(), { x, z0, z1, y } = PLAZA; g.quad([-x, y, z1], [x, y, z1], [x, y, z0], [-x, y, z0], [0, 1, 0], [[-x, -z1], [x, -z1], [x, -z0], [-x, -z0]]);
  for (const s of [-1, 1]) for (let z = z0; z < z1; z += 1.6) k.kotak(s * x - .24, s * x + .24, -.1, y + .10, z + .012, z + 1.588, { du: z * .7, ao: .6 }); for (let a = -x; a < x - .1; a += 1.6) k.kotak(a + .012, Math.min(x, a + 1.588), -.1, y + .10, z1 - .02, z1 + .4, { ao: .6 });
  const m = batu(tex.ubin, { uv: .27, normal: 1.1, lumut: .55 }), a = new T.Mesh(g.jadi(), m), b = new T.Mesh(k.jadi(), batu(tex.batu, { uv: .22, lumut: 1.2 })); a.receiveShadow = b.receiveShadow = b.castShadow = true; const G = new T.Group(); G.add(a, b); adegan.add(G); return G;
}
// Umbul-umbul: tiang bambu TEGAK tertanam di umpak batu, kain berkibar.
function buatUmbul(induk, tex) {
  const adegan = new T.Group(); induk.add(adegan);
  const u = new Tukang(), t = new Tukang(), kain = [], L = [[-5.3, 37.5, '#c8352b'], [5.3, 37.5, '#e2a51f'], [-5.3, 43.6, '#e2a51f'], [5.3, 43.6, '#c8352b']];
  for (const [x, z, w] of L) { u.kotak(x - .3, x + .3, -.1, .32, z - .3, z + .3); u.kotak(x - .2, x + .2, .32, .44, z - .2, z + .2); t.bubut([[.045, .3], [.04, 2.2], [.036, 4.4], [.028, 5.4], [0, 5.5]], 8, x, 0, z);
    const g = new T.PlaneGeometry(.78, 3.5, 6, 24); g.translate(.42, 3.45, 0); const m = new T.MeshLambertMaterial({ color: w, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = U.waktu; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vB;').replace('#include <begin_vertex>', `vec3 transformed = position; vB = uv; { float k = position.x; float f = uT*3.2 + position.y*1.6 + ${(x * .7 + z).toFixed(2)}; transformed.z += k*(.32*sin(f - k*3.) + .15*sin(f*1.7)); transformed.x *= 1. - .08*sin(f); }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;').replace('#include <color_fragment>', `float tp = min(min(vB.x, 1.-vB.x)*.78, min(vB.y, 1.-vB.y)*3.5); vec2 q = fract(vB*vec2(2.,9.))-.5; float mo = step(abs(q.x)+abs(q.y), .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92,.68,.2), max(1.-step(.05,tp), mo*.85)); if (vB.y < .10 && abs(fract(vB.x*4.)-.5)*.35 > vB.y*2.) discard;`); };
    m.customProgramCacheKey = () => `kain|${x}|${z}`; const o = new T.Mesh(g, m); o.position.set(x, 0, z); o.castShadow = o.receiveShadow = true; adegan.add(o); kain.push(o); }
  const a = new T.Mesh(u.jadi(), batu(tex.batu, { uv: .3 })), b = new T.Mesh(t.jadi(), new T.MeshLambertMaterial({ color: '#b89a52' })); a.castShadow = b.castShadow = a.receiveShadow = true; adegan.add(a, b); return adegan;
}

export function buatDunia(adegan, tex) {
  buatTanah(adegan, tex); const plaza = buatPlaza(adegan, tex), bibit = buatPohon(adegan, tex), rumputBukit = buatRumput(adegan), umbul = buatUmbul(adegan, tex), bukit = buatBukit(adegan, tex, bibit);
  const kawah = [buatGunung(adegan, tex, { x: -238, z: -980, R: 800, tinggi: 440, seed: 3 }), buatGunung(adegan, tex, { x: 470, z: -1180, R: 820, tinggi: 310, seed: 8 }), buatGunung(adegan, tex, { x: 1050, z: -650, R: 620, tinggi: 250, seed: 12 }), buatGunung(adegan, tex, { x: -1050, z: -500, R: 640, tinggi: 260, seed: 17 })];
  const atur = W => { bukit.set(W.bukit, W.tebang); rumputBukit.visible = W.bukit > .985; plaza.visible = W.plaza; rumputBukit.userData.plaza[0].visible = !W.plaza; rumputBukit.userData.plaza[1].visible = !W.plaza && !['tebang', 'gali'].some(n => W.prop.includes(n)); umbul.visible = W.umbul; bibit.pohonDepan.forEach(o => { o.visible = W.peneduh !== false; }); U.abu.value = W.abu; };
  return { kawah, atur, bibit };
}
