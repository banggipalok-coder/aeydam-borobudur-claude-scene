// tekstur.js — semua tekstur dibuat saat start. Foto CC0 dipakai hanya sebagai butiran batu/tanah.
import * as T from './lib/three.module.js';
import { acak, fbm, noise, klem, campur, TAU } from './util.js';
const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const muatGambar = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('gagal memuat ' + src)); i.src = src; });
export function tex(c, srgb = true, ulang = true) { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (ulang) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }

// tinggi (Float32Array 0..1) -> normal map
export function keNormal(H, w, h, kuat, ulang = true) {
  const [c, x] = kanvas(w, h), d = x.createImageData(w, h), D = d.data;
  const at = (i, j) => H[(ulang ? (j + h) % h : klem(j, 0, h - 1)) * w + (ulang ? (i + w) % w : klem(i, 0, w - 1))];
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const nx = (at(i - 1, j) - at(i + 1, j)) * kuat, ny = (at(i, j + 1) - at(i, j - 1)) * kuat, l = 1 / Math.hypot(nx, ny, 1);
    D[k] = (nx * l * .5 + .5) * 255; D[k + 1] = (ny * l * .5 + .5) * 255; D[k + 2] = (l * .5 + .5) * 255; D[k + 3] = 255;
  }
  x.putImageData(d, 0, 0); return tex(c, false, ulang);
}

// Balok andesit tanpa semen: susunan bata rata, sambungan rapat, butiran dari foto batu berlumut.
function batuSusun(foto, { S = 1024, baris = 14, kolom = 7, seed = 1, celah = 2.2, warna = [158, 153, 144], kontras = .5, acakLebar = .35 } = {}) {
  const R = acak(seed), [c, x] = kanvas(S, S), H = new Float32Array(S * S), hb = S / baris; x.fillStyle = '#2a2722'; x.fillRect(0, 0, S, S);
  const petak = [];
  for (let b = 0; b < baris; b++) {
    let xs = [], u = kolom < 2 ? 0 : (b % 2) * .5 + R() * .12; for (let k = 0; k < kolom; k++) xs.push((k + u + (R() - .5) * acakLebar) * S / kolom);
    for (let k = 0; k < kolom; k++) { const a = xs[k], z = k + 1 < kolom ? xs[k + 1] : xs[0] + S; petak.push([a, b * hb, z - a, hb]); }
  }
  for (const [px, py, w, h] of petak) {
    const n = .87 + R() * .22, warm = (R() - .5) * 16, sx = R() * (foto.width - w * 1.3), sy = R() * (foto.height - h * 1.3), tinggi = .55 + R() * .3, tx = (R() - .5) * .16, ty = (R() - .5) * .16;
    for (const o of [0, -S]) {
      const X = px + o; if (X > S || X + w < 0) continue;
      x.save(); x.beginPath(); x.rect(X + celah / 2, py + celah / 2, w - celah, h - celah); x.clip();
      x.fillStyle = `rgb(${warna[0] * n + warm},${warna[1] * n},${warna[2] * n - warm})`; x.fillRect(X, py, w, h);
      x.globalAlpha = kontras; x.globalCompositeOperation = 'luminosity'; x.drawImage(foto, sx, sy, w * 1.2, h * 1.2, X, py, w, h);
      x.globalAlpha = .55; x.globalCompositeOperation = 'soft-light'; x.fillStyle = n > .97 ? '#fff' : '#777'; x.fillRect(X, py, w, h); x.restore();
      for (let j = Math.max(0, py | 0); j < Math.min(S, py + h); j++) for (let i = Math.max(0, X | 0); i < Math.min(S, X + w); i++) {
        const e = Math.min(i - X, X + w - i, j - py, py + h - j); H[j * S + i] = klem(e / 7) ** .6 * .5 + tinggi * .35 + ((i - X) / w - .5) * tx + ((j - py) / h - .5) * ty;
      }
    }
  }
  const d = x.getImageData(0, 0, S, S), D = d.data;
  for (let k = 0; k < S * S; k++) { const l = (D[k * 4] + D[k * 4 + 1] + D[k * 4 + 2]) / 765, e = klem(H[k] * 1.7), m = (.5 + .5 * e) * (.62 + .55 * l + .18); H[k] += l * .32; for (let q = 0; q < 3; q++) { const abu = l * 255; D[k * 4 + q] = klem(campur(warna[q] * (.35 + l * 1.25), campur(abu, D[k * 4 + q], .6), .45) * m, 0, 255); } }
  x.putImageData(d, 0, 0); return { map: tex(c), normalMap: keNormal(H, S, S, 3.2) };
}

// ---- Relief: gambar siluet berlapis -> tinggi membulat -> normal + oklusi ----
function figur(x, cx, y, s, jenis, R) {
  x.save(); x.translate(cx, y); x.scale(s, s); x.lineCap = x.lineJoin = 'round';
  const E = (a, b, r, q = r, t = 0) => { x.beginPath(); x.ellipse(a, b, r, q, t, 0, TAU); x.fill(); }, L = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  if (jenis === 'duduk') { E(0, -14, 50, 17); E(-26, -26, 28, 12, .3); E(26, -26, 28, 12, -.3); x.beginPath(); x.moveTo(-19, -28); x.lineTo(-27, -86); x.quadraticCurveTo(0, -98, 27, -86); x.lineTo(19, -28); x.fill(); L(12, -25, -80, -40, -50, -10, -34); L(12, 25, -80, 40, -50, 10, -34); E(0, -114, 17, 20); E(0, -138, 9, 9); }
  if (jenis === 'berdiri') { const g = R() < .5 ? 1 : -1; L(15, -9, 0, -11, -46); L(15, 12, 0, 9, -46); x.beginPath(); x.moveTo(-22, -38); x.lineTo(-17, -84); x.lineTo(-24, -124); x.lineTo(24, -124); x.lineTo(16, -84); x.lineTo(23, -38); x.fill(); L(11, 22 * g, -118, 40 * g, -92, 32 * g, -140); L(11, -22 * g, -118, -34 * g, -90, -12 * g, -76); E(3 * g, -146, 15, 18); x.beginPath(); x.moveTo(-15, -158); x.lineTo(0, -188); x.lineTo(16, -158); x.fill(); }
  if (jenis === 'pohon') { L(15, 0, 0, 5, -70, -4, -118); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 54; E(Math.cos(a) * r, -152 + Math.sin(a) * r * .85, 13 + R() * 5, 9, R() * 3); } }
  if (jenis === 'gajah') { E(0, -72, 72, 46); E(76, -96, 33, 36); E(58, -98, 17, 30, .2); L(17, 100, -86, 114, -50, 106, -14, 122, -6); for (const a of [-50, -20, 26, 50]) L(23, a, -48, a, -8); L(8, -70, -82, -86, -40); L(8, 98, -66, 122, -60); }
  if (jenis === 'kapal') { x.beginPath(); x.moveTo(-175, -76); x.quadraticCurveTo(-130, -24, -70, -20); x.lineTo(100, -20); x.quadraticCurveTo(150, -28, 185, -88); x.lineTo(122, -58); x.lineTo(-118, -56); x.fill(); L(10, -56, -52, -46, -216); L(10, 62, -52, 54, -200); x.beginPath(); x.moveTo(-136, -198); x.lineTo(24, -214); x.lineTo(12, -106); x.lineTo(-112, -96); x.fill(); x.beginPath(); x.moveTo(30, -194); x.lineTo(130, -176); x.lineTo(114, -92); x.lineTo(40, -98); x.fill(); L(7, -158, -8, 150, -8); for (let i = 0; i < 6; i++) E(-90 + i * 34, -64, 9, 12); for (let i = 0; i < 9; i++) { x.lineWidth = 7; x.beginPath(); x.arc(-180 + i * 45, 14, 20, Math.PI, 0); x.stroke(); } }
  if (jenis === 'rumah') { x.fillRect(-60, -16, 120, 16); for (const a of [-48, -16, 16, 48]) x.fillRect(a - 5, -92, 10, 80); x.beginPath(); x.moveTo(-86, -90); x.lineTo(-48, -138); x.lineTo(48, -138); x.lineTo(86, -90); x.fill(); x.beginPath(); x.moveTo(-34, -142); x.lineTo(0, -182); x.lineTo(34, -142); x.fill(); }
  if (jenis === 'payung') { L(7, 0, 0, 0, -190); x.beginPath(); x.moveTo(-52, -186); x.quadraticCurveTo(0, -246, 52, -186); x.fill(); }
  x.restore();
}
function relief(foto) {
  const P = 768, W = P * 4, Ht = P * 2, [a, x] = kanvas(W, Ht), R = acak(77);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, Ht);
  const isi = [
    [['kapal', 384, 1.75]], [['duduk', 384, 2.3], ['berdiri', 150, 1.9], ['berdiri', 620, 1.9], ['payung', 384, 2.3]], [['gajah', 330, 2], ['berdiri', 640, 1.95], ['payung', 300, 2.35]], [['pohon', 150, 2.5], ['duduk', 390, 2], ['duduk', 610, 1.8]],
    [['rumah', 250, 2.5], ['berdiri', 520, 2.1], ['berdiri', 670, 1.95]], [['berdiri', 120, 2.1], ['berdiri', 270, 2.15], ['pohon', 440, 2.3], ['berdiri', 640, 2.15]], [['duduk', 180, 1.9], ['rumah', 400, 2.7], ['duduk', 620, 1.9]], [['berdiri', 110, 2], ['gajah', 370, 1.8], ['pohon', 660, 2.4]]];
  isi.forEach((l, k) => { const ox = (k % 4) * P, oy = (k >> 2) * P; x.save(); x.beginPath(); x.rect(ox + 14, oy + 14, P - 28, P - 28); x.clip(); x.fillStyle = x.strokeStyle = '#fff'; x.fillRect(ox, oy + P - 88, P, 88); for (const [j, cx, s] of l) figur(x, ox + cx, oy + P - 96, s * 1.28, j, R); for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(ox + R() * P, oy + 40 + R() * 60, 34, 13, R() - .5, 0, TAU); x.fill(); } x.restore(); });
  const ambil = px => { const [b, y] = kanvas(W, Ht); y.filter = `blur(${px}px)`; y.drawImage(a, 0, 0); return y.getImageData(0, 0, W, Ht).data; };
  const b1 = ambil(2), b2 = ambil(8), b3 = ambil(18), H = new Float32Array(W * Ht), [c, z] = kanvas(W, Ht);
  z.fillStyle = z.createPattern(foto, 'repeat'); z.fillRect(0, 0, W, Ht); const d = z.getImageData(0, 0, W, Ht), D = d.data;
  for (let k = 0; k < W * Ht; k++) {
    const i = k % W, j = (k / W) | 0, m = b1[k * 4] / 255, n = b2[k * 4] / 255, o = b3[k * 4] / 255, l = (D[k * 4] + D[k * 4 + 1] + D[k * 4 + 2]) / 765;
    const sel = Math.min(i % 256, 256 - i % 256, (j + ((i / 256 | 0) % 2) * 0) % 154, 154 - j % 154) < 1.6 ? .55 : 1;   // sambungan balok menerus di relief
    H[k] = (m * .42 + m * n * .95) + l * .13 + (sel - 1) * .25; const gelap = (.58 + .42 * m + .22 * m * n) * (1 - .5 * o * (1 - m)) * sel;
    for (let q = 0; q < 3; q++) D[k * 4 + q] = klem([172, 160, 142][q] * (.55 + l * .85) * gelap, 0, 255);
  }
  z.putImageData(d, 0, 0); return { map: tex(c, true, false), normalMap: keNormal(H, W, Ht, 5.5, false) };
}

function daun(kisi, warna) {   // gugus daun lebar, tiap helai punya tulang & gradasi
  const S = 512, [c, x] = kanvas(S, S), R = acak(kisi); x.lineCap = 'round';
  x.strokeStyle = '#4a3a1c'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.moveTo(256, 256); x.quadraticCurveTo(256 + Math.cos(a) * 80, 256 + Math.sin(a) * 60, 256 + Math.cos(a + .3) * 175, 256 + Math.sin(a + .3) * 175); x.stroke(); }
  for (let i = 0; i < 62; i++) {
    const a = R() * TAU, r = 40 + Math.sqrt(R()) * 165, p = 34 + R() * 20, l = p * .56; x.save(); x.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); x.rotate(a + (R() - .5) * 1.5);
    const g = x.createLinearGradient(-p, 0, p, 0), [h, s, v] = warna(R); g.addColorStop(0, `hsl(${h - 6},${s}%,${v * .74}%)`); g.addColorStop(1, `hsl(${h + 6},${s}%,${v * 1.12}%)`); x.fillStyle = g;
    x.beginPath(); x.moveTo(-p, 0); x.quadraticCurveTo(-p * .3, -l * 1.25, p, 0); x.quadraticCurveTo(-p * .3, l * 1.25, -p, 0); x.fill();
    x.fillStyle = 'rgba(0,30,0,.16)'; x.beginPath(); x.moveTo(-p, 0); x.quadraticCurveTo(-p * .3, l * 1.25, p, 0); x.fill(); x.strokeStyle = 'rgba(235,255,170,.35)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-p, 0); x.lineTo(p * .85, 0); x.stroke(); x.restore();
  }
  return tex(c, true, false);
}
function pelepah() { // separuh pelepah kelapa: tulang di bawah (v=0), anak daun ke atas
  const [c, x] = kanvas(1024, 256), R = acak(5); x.lineCap = 'round';
  for (let i = 0; i < 88; i++) { const u = i / 88, X = 20 + u * 950, L = Math.sin(Math.min(1, u * 1.5 + .22) * Math.PI * .5) * (1 - u ** 4 * .75) * 238; const h = 74 + R() * 22; x.fillStyle = `hsl(${h},${52 + R() * 14}%,${27 + R() * 15}%)`; x.beginPath(); x.moveTo(X - 6, 252); x.quadraticCurveTo(X + 20, 252 - L * .5, X + 46 + R() * 16, 252 - L); x.quadraticCurveTo(X + 34, 252 - L * .45, X + 8, 252); x.fill(); }
  x.fillStyle = '#8d8a3c'; x.fillRect(0, 246, 1000, 10); return tex(c, true, false);
}
function kulit() {
  const S = 512, H = new Float32Array(S * S), [c, x] = kanvas(S, S), d = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = j * S + i, w = fbm(i / 64, j / 128, 3, 8 >> 0) * 26, a = Math.abs(Math.sin((i + w) / S * Math.PI * 11)), g = klem(a * 1.5) ** .7 * (.75 + .25 * noise(i / 8, j / 32, 0)); H[k] = g; const v = .36 + .64 * g; d.data.set([142 * v, 116 * v, 86 * v, 255], k * 4); }
  x.putImageData(d, 0, 0); return { map: tex(c), normalMap: keNormal(H, S, S, 3) };
}
function derau() { const S = 256, [c, x] = kanvas(S, S), d = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) d.data.set([fbm(i / 32, j / 32, 5, 8) * 255, fbm(i / 16 + .5, j / 16, 4, 16) * 255, noise(i / 4, j / 4, 64) * 255, 255], (j * S + i) * 4); x.putImageData(d, 0, 0); return tex(c, false); }
function rerata(foto, S = 1024, k = .5) { // foto tanah -> peta detail abu di sekitar 0.5
  const [c, x] = kanvas(S, S); x.filter = 'grayscale(1) contrast(1.15)'; x.drawImage(foto, 0, 0, S, S); const d = x.getImageData(0, 0, S, S), D = d.data; let m = 0; for (let i = 0; i < D.length; i += 4) m += D[i]; m /= D.length / 4;
  for (let i = 0; i < D.length; i += 4) { const v = 127 + (D[i] - m) * k * 2; D[i] = D[i + 1] = D[i + 2] = v; } x.putImageData(d, 0, 0); return tex(c, false);
}
function kepul() { const S = 256, [c, x] = kanvas(S, S), d = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S * 2 - 1, v = j / S * 2 - 1, n = fbm(i / 40, j / 40, 5), r = Math.hypot(u, v) + (n - .5) * .75, a = klem((.82 - r) * 2.1); const s = klem(.86 + (n - .5) * .5 - v * .2); d.data.set([255 * s, 255 * s, 255 * s, 255 * a * a * (3 - 2 * a)], (j * S + i) * 4); } x.putImageData(d, 0, 0); return tex(c, true, false); }

export async function buatTekstur() {
  try { const f = new FontFace('Anton', `url(${window.GAMBAR?.Anton || 'font/Anton-Regular.ttf'})`); document.fonts.add(await f.load()); } catch (e) { console.log('font Anton tidak termuat, memakai cadangan'); }
  const [lumut, rumput] = await Promise.all(['mossy_rock', 'leafy_grass'].map(n => muatGambar(window.GAMBAR?.[n] || `tex/${n}.jpg`)));
  return {
    batu: batuSusun(lumut, { seed: 3 }), ubin: batuSusun(lumut, { seed: 9, baris: 7, kolom: 5, celah: 5, warna: [176, 168, 152], kontras: .42, acakLebar: .5 }), balok: batuSusun(lumut, { S: 256, seed: 5, baris: 1, kolom: 1, celah: 7, warna: [186, 178, 164], kontras: .5, acakLebar: 0 }), relief: relief(lumut),
    daunLebar: daun(11, R => [72 + R() * 26, 62 + R() * 16, 30 + R() * 14]), daunGelap: daun(23, R => [92 + R() * 26, 48 + R() * 14, 24 + R() * 11]), pelepah: pelepah(), kulit: kulit(), derau: derau(), detail: rerata(rumput), kepul: kepul(),
  };
}
