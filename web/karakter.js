// karakter.js — dua tokoh orisinal, digambar 2D per frame dari rig parametrik (IK lengan & kaki), lalu ditaruh di dunia 3D.
// Satuan gambar: telapak di (0,0), y ke atas negatif, tinggi tokoh ±1200 satuan = 2,1 m.
import * as T from './lib/three.module.js';
import { klem, campur, TAU } from './util.js';
import { ARAH_MATAHARI } from './langit.js';
const INK = '#17120f', PUTIH = '#ffffff', SK = 1.5, KW = 1000, KH = 1420, KAKI = 1350, M = 2.1 / 1200;   // M: meter per satuan
// ---- parameter wajah; semua ekspresi = angka, jadi pergantian selalu bisa dicampur halus ----
const N = { lu: .16, ll: 0, eh: 1, ring: 0, pr: 1, by: 0, ba: 0, as: 0, mw: 58, mc: .55, mo: 0, gg: 0, ms: 0, bi: 0 };
export const WAJAH = {
  tenang: N, senang: { ...N, mc: 1, mw: 78, ll: .12, by: -6 }, girang: { ...N, mc: .9, mw: 92, mo: .62, gg: 1, ll: .26, by: -20, lu: .06 },
  kaget: { ...N, lu: -.15, eh: 1.22, ring: 1, pr: .58, by: -46, ba: -.25, mw: 46, mc: -.1, mo: 1, bi: 1 }, takjub: { ...N, lu: -.1, eh: 1.16, ring: 0, pr: 1.12, by: -34, ba: -.15, mw: 62, mc: .45, mo: .55, gg: .6 },
  curiga: { ...N, lu: .5, ll: .2, ba: .5, as: .7, mw: 52, mc: -.25, ms: .5 }, bangga: { ...N, lu: .42, by: -8, as: .35, mw: 74, mc: .75, ms: .8 }, sedih: { ...N, lu: .3, by: -10, ba: -.75, mw: 52, mc: -.75 },
  serius: { ...N, lu: .26, ba: .35, mw: 54, mc: .02 }, bicara: { ...N, mc: .5, mw: 66, mo: .42, gg: .8, by: -12, lu: .1 },
};
export const campurWajah = (a, b, k) => { const o = {}; for (const n in N) o[n] = campur(a[n], b[n], k); return o; };

const ik = (ax, ay, bx, by, l1, l2, s) => { let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); const mx = (l1 + l2) * .995; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } const a = Math.acos(klem((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d || 1), -1, 1)), b = Math.atan2(dy, dx) + s * a; return [[ax + Math.cos(b) * l1, ay + Math.sin(b) * l1], [ax + dx, ay + dy], b]; };

function gambar(x, jenis, P) {
  P.kedip *= 1 - klem(P.wajah.ring * 1.5);   // mata terbelalak tidak ikut berkedip
  const H = jenis === 'hero', W = P.wajah; x.setTransform(SK, 0, 0, SK, SK * KW / 2, SK * KAKI); x.clearRect(-KW / 2, -KAKI, KW, KH); x.lineCap = x.lineJoin = 'round';
  const jalur = f => { x.beginPath(); f(x); }, isi = (w, f, l = 13, s = INK) => { jalur(f); if (w) { x.fillStyle = w; x.fill(); } if (l) { x.lineWidth = l; x.strokeStyle = s; x.stroke(); } }, garis = (l, w, ...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.lineWidth = l; x.strokeStyle = w; x.stroke(); }, elip = (w, a, b, r, q = r, l = 0, t = 0) => isi(w, c => c.ellipse(a, b, r, q, t, 0, TAU), l);
  const jepit = (f, g) => { x.save(); jalur(f); x.clip(); g(); x.restore(); };
  const px = P.pinggul[0], py = P.pinggul[1], hem = -430 + py;
  // --- kaki: garis tipis, lutut dari IK, sepatu selalu rata di tanah kecuali sedang melangkah ---
  for (const s of [-1, 1]) { const f = s < 0 ? P.kakiKi : P.kakiKa, ax = px + s * 46, ay = hem - 6, ak = [f[0] - f[3] * 8, f[1] - 40]; const [lt, uj] = ik(ax, ay, ak[0], ak[1], 205, 205, f[3] < 0 ? 1 : -1); x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(lt[0], lt[1], uj[0], uj[1]); x.lineWidth = 17; x.strokeStyle = INK; x.stroke();
    x.save(); x.translate(uj[0], uj[1] + 40); x.rotate(f[2]); x.scale(f[3], 1); isi(H ? '#7b4a26' : '#8e2f45', c => { c.moveTo(-27, -4); c.quadraticCurveTo(-32, -42, -4, -44); c.quadraticCurveTo(14, -42, 30, -30); c.quadraticCurveTo(66, -26, 66, -4); c.closePath(); }, 10); garis(6, H ? '#c08a4e' : '#e6a53a', -14, -26, 22, -22); garis(9, INK, -28, -3, 66, -3); x.restore(); }
  // --- badan condong berputar di pinggul ---
  x.save(); x.translate(px, hem); x.rotate(P.condong); x.scale(1 / Math.sqrt(P.gencet), P.gencet); x.translate(0, 430);
  const bahu = 78 + P.napas * 3, atas = -742, tepi = H ? 116 : 104;
  const lengan = s => { const g = s < 0 ? P.tanganKi : P.tanganKa, ax = s * (bahu - 6), ay = -706; const V = P.sikuArah || [s, .45], c1 = ik(ax, ay, ax + g[0], ay + g[1], 152, 150, 1), c2 = ik(ax, ay, ax + g[0], ay + g[1], 152, 150, -1), nl = c => c[0][0] * V[0] + c[0][1] * V[1]; const [sk, uj, ar] = nl(c1) > nl(c2) ? c1 : c2;   // siku selalu keluar/ke bawah, tidak pernah melipat ke dada
    const jari = Math.atan2(uj[1] - sk[1], uj[0] - sk[0]);
    x.beginPath(); x.moveTo(ax, ay); x.lineTo(sk[0], sk[1]); x.lineTo(uj[0], uj[1]); x.lineWidth = 16; x.strokeStyle = INK; x.stroke();
    // telapak lingkaran + jari; dipasang di ujung IK sehingga tidak pernah lepas dari lengan
    x.save(); x.translate(uj[0], uj[1]); x.rotate(jari); const J = P[s < 0 ? 'jariKi' : 'jariKa']; if (J === 'tunjuk') isi(PUTIH, c => c.roundRect(10, -11, 58, 21, 11), 9); if (J === 'buka') for (const a of [-.95, -.34, .03, .40]) { x.save(); x.rotate(a); isi(PUTIH, c => c.roundRect(12, -9, a < -.9 ? 38 : 50, 18, 9), 8); x.restore(); } isi(PUTIH, c => c.arc(6, 0, 27, 0, TAU), 10); if (J === 'tunjuk') { garis(6, INK, 0, 8, 17, 10); garis(6, INK, -2, 18, 12, 20); } if (J === 'buka') elip(PUTIH, 8, 0, 21); x.restore();
    // lengan baju pendek: menutup sendi bahu, menyatu dengan badan
    x.save(); x.translate(ax, ay); x.rotate(ar - Math.PI / 2); isi(H ? '#149089' : '#f4b51e', c => { c.moveTo(-28, -18); c.quadraticCurveTo(0, -40, 28, -18); c.lineTo(35, 58); c.quadraticCurveTo(0, 70, -35, 58); c.closePath(); }, 12); jepit(c => { c.moveTo(-28, -18); c.quadraticCurveTo(0, -40, 28, -18); c.lineTo(35, 58); c.quadraticCurveTo(0, 70, -35, 58); }, () => { x.fillStyle = 'rgba(20,20,60,.17)'; x.fillRect(10, -50, 60, 160); garis(11, H ? '#f1c04a' : '#b2284f', -46, 45, 0, 57, 46, 45); }); x.restore(); };
  const muka = [P.atasKi && -1, P.atasKa && 1]; for (const s of [-1, 1]) if (!muka.includes(s) && (s < 0 ? P.belakangKi : P.belakangKa)) lengan(s);
  const badan = c => { c.moveTo(-bahu, atas + 10); c.quadraticCurveTo(0, atas - 22, bahu, atas + 10); c.quadraticCurveTo(tepi - 10, -600, tepi, -452); c.quadraticCurveTo(0, -418, -tepi, -452); c.quadraticCurveTo(-tepi + 10, -600, -bahu, atas + 10); c.closePath(); };
  if (H) {
    const kain = c => { c.moveTo(-108, -475); c.lineTo(108, -475); c.lineTo(122 + P.kibar * 5, -392); c.quadraticCurveTo(30, -362, -10, -384); c.quadraticCurveTo(-70, -366, -122 + P.kibar * 5, -394); c.closePath(); }; isi('#6b3a22', kain, 12); jepit(kain, () => { for (let i = -5; i < 6; i++) for (let j = 0; j < 4; j++) { const a = i * 27 + (j % 2) * 13, b = -462 + j * 24; isi('#d9a24a', c => { c.moveTo(a, b - 8); c.lineTo(a + 7, b); c.lineTo(a, b + 8); c.lineTo(a - 7, b); }, 0); } x.fillStyle = 'rgba(10,0,20,.25)'; x.fillRect(42, -480, 100, 130); });
    isi('#17a39a', badan, 14); jepit(badan, () => { x.fillStyle = 'rgba(8,30,70,.22)'; jalur(c => { c.moveTo(38, -780); c.quadraticCurveTo(66, -600, 48, -400); c.lineTo(160, -400); c.lineTo(160, -780); }); x.fill(); x.fillStyle = 'rgba(255,255,255,.16)'; jalur(c => { c.ellipse(-66, -640, 15, 82, .12, 0, TAU); }); x.fill();
      isi('#f1c04a', c => { c.moveTo(-15, -780); c.lineTo(15, -780); c.lineTo(17, -400); c.lineTo(-17, -400); }, 0); garis(5, '#a8741c', -17, -760, -18, -440); garis(5, '#a8741c', 17, -760, 18, -440); for (const y of [-672, -612, -552]) elip('#fff3c4', 0, y, 8, 8, 4);
      x.fillStyle = '#b3222c'; x.fillRect(-140, -500, 280, 34); garis(5, '#f1c04a', -140, -492, 140, -492); garis(5, '#f1c04a', -140, -474, 140, -474); garis(7, INK, -140, -503, 140, -503); garis(5, 'rgba(0,40,50,.35)', -84, -560, -60, -520); garis(5, 'rgba(0,40,50,.35)', 78, -570, 60, -524); });
    isi('#f1c04a', c => { c.moveTo(-46, atas + 2); c.quadraticCurveTo(0, atas + 40, 46, atas + 2); c.lineTo(38, atas - 16); c.lineTo(-38, atas - 16); c.closePath(); }, 9);
  } else {
    const sr = c => { c.moveTo(-96, -470); c.lineTo(96, -470); c.quadraticCurveTo(104, -380, 84 + P.kibar * 4, -262); c.quadraticCurveTo(0, -244, -84 + P.kibar * 4, -262); c.quadraticCurveTo(-104, -380, -96, -470); c.closePath(); }; isi('#8e2348', sr, 13); jepit(sr, () => { for (let i = -4; i < 5; i++) for (let j = 0; j < 7; j++) { const a = i * 32 + (j % 2) * 16, b = -452 + j * 31; elip('#e3a43c', a, b, 6); garis(4, '#c4683c', a - 11, b, a + 11, b); } x.fillStyle = '#e3a43c'; x.fillRect(-120, -284, 240, 10); x.fillStyle = 'rgba(20,0,40,.28)'; jalur(c => { c.moveTo(30, -480); c.lineTo(20, -240); c.lineTo(130, -240); c.lineTo(130, -480); }); x.fill(); garis(6, 'rgba(30,0,20,.5)', 20, -470, 6, -250); });
    isi('#fbc02a', badan, 14); jepit(badan, () => { for (let i = -4; i < 5; i++) for (let j = 0; j < 9; j++) { const a = i * 38 + (j % 2) * 19, b = -735 + j * 36; for (let k = 0; k < 4; k++) elip('rgba(222,128,14,.5)', a + Math.cos(k * TAU / 4) * 6, b + Math.sin(k * TAU / 4) * 6, 4.4); } x.fillStyle = 'rgba(150,50,20,.20)'; jalur(c => { c.moveTo(36, -780); c.quadraticCurveTo(62, -600, 44, -400); c.lineTo(160, -400); c.lineTo(160, -780); }); x.fill();
      isi('#fff6dc', c => { c.moveTo(-50, -770); c.lineTo(0, -520); c.lineTo(50, -770); c.lineTo(30, -770); c.lineTo(0, -600); c.lineTo(-30, -770); }, 5); isi('#b2284f', c => { c.moveTo(-30, -775); c.lineTo(0, -606); c.lineTo(30, -775); }, 5); garis(7, '#fff6dc', 0, -520, 0, -420); for (let i = -4; i < 5; i++) elip('#fff6dc', i * 27, -444 + Math.abs(i) * -2.4, 15, 13, 4); });
    for (const y of [-600, -556, -512]) elip('#ffe9a0', 0, y, 9, 9, 5);
  }
  for (const s of [-1, 1]) if (!muka.includes(s) && !(s < 0 ? P.belakangKi : P.belakangKa)) lengan(s);
  // --- kepala besar ---
  x.save(); x.translate(P.kepala[0], -738 + P.kepala[1]); x.rotate(P.miring); x.translate(0, -212); const t = P.toleh, fx = t * 58, fy = P.dongak * -26, k = P.kibar;
  if (H) { // ujung ikat kepala berkibar di belakang
    for (const [a, l] of [[.18, 150], [.55, 120]]) isi('#c01f2b', c => { const e = [205 + l * Math.cos(a + k * .35), -70 + l * Math.sin(a + k * .5)]; c.moveTo(196, -96); c.quadraticCurveTo(196 + l * .6, -110 + k * 40 + a * 70, e[0], e[1] - 10); c.lineTo(e[0] - 10, e[1] + 30); c.quadraticCurveTo(200 + l * .4, -50 + a * 60 + k * 20, 192, -56); c.closePath(); }, 11);
  } else { // rambut belakang + sanggul + untaian melati
    isi('#231712', c => c.ellipse(4 - fx * .3, -6, 250, 238, 0, 0, TAU), 14); isi('#2c1c15', c => c.ellipse(58 - fx, -262, 112, 84, .2, 0, TAU), 14); x.strokeStyle = '#4d3427'; x.lineWidth = 7; for (const r of [46, 74]) { x.beginPath(); x.ellipse(58 - fx, -262, r * 1.1, r * .8, .2, 3.4, 5.4); x.stroke(); }
    for (let i = 0; i < 9; i++) { const a = 2.75 + i * .26, bx = 58 - fx + Math.cos(a) * 118, by = -258 + Math.sin(a) * 88; for (let q = 0; q < 5; q++) elip('#fffef2', bx + Math.cos(q * TAU / 5 + i) * 12, by + Math.sin(q * TAU / 5 + i) * 12, 11, 11, 4); elip('#f5c63a', bx, by, 6); }
    for (let i = 0; i < 5; i++) elip('#fffef2', 176 - fx * .6 + i * 5 + k * i * 4, -218 + i * 25, 12, 14, 4);
  }
  const kpl = c => c.ellipse(0, 0, 234, 220, 0, 0, TAU); isi(PUTIH, kpl, 0); jepit(kpl, () => { x.fillStyle = 'rgba(120,140,190,.17)'; jalur(c => { c.ellipse(0, 0, 300, 300, 0, 0, TAU); c.ellipse(-44, -34, 246, 236, 0, 0, TAU, true); }); x.fill('evenodd'); });
  // wajah
  x.save(); jalur(kpl); x.clip(); x.translate(fx, fy + 18); const jarak = 84 * (1 - Math.abs(t) * .12);
  for (const s of [-1, 1]) {
    x.save(); x.translate(s * jarak, 0); x.scale(1 - klem(s * t) * .16, 1); const rx = 42 * W.eh, ry = 57 * W.eh, lu = klem(Math.max(W.lu, campur(W.lu, 1, P.kedip)), -.2, 1), ll = campur(W.ll, .0, P.kedip), pr = W.pr;
    if (lu > .9) { x.beginPath(); x.moveTo(-38, 12); x.quadraticCurveTo(0, 34, 38, 12); x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); }
    else {
      if (W.ring > .02) { x.globalAlpha = klem(W.ring * 1.6); isi('#fff', c => c.ellipse(0, 0, rx, ry, 0, 0, TAU), 9); x.globalAlpha = 1; }
      const yl = -ry + lu * 2 * ry, yb = ry - ll * 1.6 * ry; const mr = -s * W.ba * .34; x.save(); x.rotate(mr); x.beginPath(); x.rect(-90, yl, 180, Math.max(0, yb - yl)); x.clip(); x.beginPath(); x.ellipse(0, 0, rx + 5, ry + 5, 0, 0, TAU); x.clip(); x.rotate(-mr);
      const ex = P.lirik[0] * 17, ey = P.lirik[1] * 17 + 3, a = 28 * pr, b = 39 * pr; elip('#1a100c', ex, ey, a, b); x.beginPath(); x.ellipse(ex, ey + b * .42, a * .62, b * .38, 0, 0, TAU); x.fillStyle = 'rgba(122,74,44,.85)'; x.fill(); elip('#fff', ex - a * .34, ey - b * .40, a * .36, a * .40); elip('rgba(255,255,255,.9)', ex + a * .36, ey + b * .30, a * .16); x.restore();
      if (lu > 0) { const w = rx * Math.sqrt(klem(1 - (yl / ry) ** 2, .32, 1)) + 7; x.save(); x.rotate(mr); x.beginPath(); x.moveTo(-w, yl + 9); x.quadraticCurveTo(0, yl - 9, w, yl + 9); x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); if (!H) garis(8, INK, s * w, yl + 9, s * (w + 17), yl - 5); x.restore(); }
      if (ll > .06) { x.beginPath(); x.moveTo(-30, yb + 4); x.quadraticCurveTo(0, yb - 8, 30, yb + 4); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); }
    }
    x.restore();
    const by = -92 + W.by - (s > 0 ? W.as * 26 : -W.as * 8) + P.kedip * 7, bx = s * jarak; x.save(); x.translate(bx, by); x.rotate(s * W.ba * -.42 * -1 * -1); x.beginPath(); x.moveTo(-40, 7); x.quadraticCurveTo(0, -13, 40, 7); x.lineWidth = H ? 17 : 12; x.strokeStyle = INK; x.stroke(); x.restore();
  }
  { // mulut
    const w = W.mw * (1 - W.mo * W.bi * .1), c = W.mc * 26, my = 104 + W.mo * 4, mx = W.ms * 16, kr = -c * .5 - W.ms * 2, kn = -c * .5 - W.ms * 15, bk = W.mo * 104; x.save(); x.translate(mx, my);
    if (W.mo < .05) { x.beginPath(); x.moveTo(-w, kr); x.quadraticCurveTo(0, c * 1.5, w, kn); x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); if (W.mc > .7) { garis(8, INK, -w - 8, kr + 5, -w + 5, kr - 7); garis(8, INK, w + 8, kn + 5, w - 5, kn - 7); } }
    else { const r = W.bi, f = q => { q.moveTo(-w, kr); q.bezierCurveTo(-w * .7, campur(kr + 4, -bk * .55, r), w * .7, campur(kn + 4, -bk * .55, r), w, kn); q.bezierCurveTo(w * 1.02, bk * .95, -w * 1.02, bk * .95, -w, kr); q.closePath(); }; isi('#5b1420', f, 11); jepit(f, () => { if (W.gg > .1) { x.globalAlpha = klem(W.gg * 1.5); isi('#fff', q => q.roundRect(-w, kr - 24, w * 2, 24 + bk * .20, 8), 0); x.globalAlpha = 1; } elip('#ef6f73', 0, bk * .80, w * .60, bk * .30); }); isi(null, f, 11); }
    x.restore();
  }
  x.restore(); isi(null, kpl, 17);
  // rambut depan + penutup kepala
  if (H) {
    const rb = c => { c.moveTo(-226, -62); c.bezierCurveTo(-250, -230, -110, -268, 0, -262); c.bezierCurveTo(130, -268, 246, -220, 226, -62); c.quadraticCurveTo(120, -128, 0, -128); c.quadraticCurveTo(-120, -128, -226, -62); c.closePath(); }; 
    isi('#1f1613', c => { c.moveTo(-90, -236); c.quadraticCurveTo(-74, -292, -36, -300); c.quadraticCurveTo(-34, -276, -20, -262); c.quadraticCurveTo(4, -312, 48, -314); c.quadraticCurveTo(40, -282, 52, -262); c.quadraticCurveTo(78, -290, 112, -282); c.quadraticCurveTo(100, -250, 108, -228); c.closePath(); }, 12);
    isi('#c9242f', rb, 14); jepit(rb, () => { for (let i = -5; i < 6; i++) for (let j = 0; j < 4; j++) { const a = i * 48 + (j % 2) * 24 + fx * .4, b = -242 + j * 42 + Math.abs(i) * 5; isi('#f6c453', c => { c.moveTo(a, b - 10); c.lineTo(a + 9, b); c.lineTo(a, b + 10); c.lineTo(a - 9, b); }, 0); } x.strokeStyle = '#f1c04a'; x.lineWidth = 8; x.beginPath(); x.moveTo(-232, -76); x.quadraticCurveTo(0, -164, 232, -76); x.stroke(); x.fillStyle = 'rgba(60,0,30,.26)'; jalur(c => { c.moveTo(120, -290); c.quadraticCurveTo(170, -160, 150, -60); c.lineTo(260, -40); c.lineTo(260, -290); }); x.fill(); garis(7, 'rgba(80,0,10,.55)', -170, -190, -60, -236); garis(7, 'rgba(80,0,10,.55)', 60, -236, 176, -186); });
    isi('#e23540', c => c.ellipse(206, -84, 27, 23, .5, 0, TAU), 11);
  } else {
    const rb = c => { c.moveTo(-232, 26); c.bezierCurveTo(-262, -170, -120, -250, 0, -244); c.bezierCurveTo(130, -250, 262, -170, 232, 26); c.bezierCurveTo(214, -66, 150, -112, 12 + fx * .7, -168); c.bezierCurveTo(-130, -112, -212, -66, -232, 26); c.closePath(); }; isi('#2a1a13', rb, 14); jepit(rb, () => { x.strokeStyle = '#58402f'; x.lineWidth = 9; for (const a of [70, 128]) { x.beginPath(); x.moveTo(fx - 4, -214); x.quadraticCurveTo(-a, -200, -a - 66, -70); x.stroke(); } x.lineWidth = 7; x.beginPath(); x.moveTo(fx + 30, -214); x.quadraticCurveTo(130, -190, 196, -84); x.stroke(); });
    for (const s of [-1, 1]) { elip('#f6c02f', s * 230, 62, 13, 13, 7); isi('#f6c02f', c => c.ellipse(s * 230 + k * 5, 92, 9, 17, 0, 0, TAU), 6); }
  }
  if (P.keringat > .02) { x.globalAlpha = klem(P.keringat * 2); isi('#9fdcff', c => { const a = -214, b = -40 + (1 - P.keringat) * 90; c.moveTo(a, b - 34); c.quadraticCurveTo(a + 28, b + 4, a, b + 16); c.quadraticCurveTo(a - 28, b + 4, a, b - 34); }, 7); x.globalAlpha = 1; }
  x.restore(); for (const s of muka) if (s) lengan(s); x.restore();
}

const campurAlpha = { transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor };
export const TEMBUS = { ...campurAlpha, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };        // partikel: tidak mengubah topeng karakter
export class Tokoh {
  constructor(adegan, jenis, pajanan) {
    const c = this.c = document.createElement('canvas'); c.width = KW * SK; c.height = KH * SK; this.x = c.getContext('2d'); this.jenis = jenis; const t = this.t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const w = KW * M, h = KH * M, g = new T.PlaneGeometry(w, h); g.translate(0, h / 2 - (KH - KAKI) * M, 0); this.G = new T.Group(); adegan.add(this.G);
    // kartu: warna dibalik lewat tonemap supaya putih kepala tetap putih bersih
    const sh = (potong, warna) => new T.ShaderMaterial({ uniforms: { m: { value: t }, L: { value: new T.Color('#fffdf9') }, P: pajanan }, side: T.DoubleSide, ...campurAlpha, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, depthWrite: potong, colorWrite: warna, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D m; uniform vec3 L; uniform float P; void main(){ vec4 c=texture2D(m,u); if(c.a<${potong ? '.5' : '.01'}) discard; vec3 y=clamp(c.rgb*L*.965,0.,.965); vec3 a=2.51-2.43*y,b=.03-.59*y,d=-.14*y; gl_FragColor=vec4((-b+sqrt(max(b*b-4.*a*d,0.)))/(2.*a)/P, c.a); }` });
    const a = this.kartu = new T.Mesh(g, sh(false, true)), b = new T.Mesh(g, sh(true, false)); a.renderOrder = 5; b.renderOrder = 6; a.add(b); this.G.add(a);
    // bayangan jatuh: siluet yang menghadap matahari -> bayangan utuh memanjang di tanah, mulai tepat dari telapak
    const s = this.bayang = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, alphaTest: .5, colorWrite: false, depthWrite: false, side: T.DoubleSide, shadowSide: T.DoubleSide })); s.castShadow = true; s.rotation.y = Math.atan2(ARAH_MATAHARI.x, ARAH_MATAHARI.z); this.G.add(s);
    this.kontak = [0, 1].map(() => { const o = new T.Mesh(new T.PlaneGeometry(.42, .20), new T.ShaderMaterial({ ...TEMBUS, depthWrite: false, uniforms: { k: { value: .7 } }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float k; void main(){float r=length(u); gl_FragColor=vec4(.02,.02,.05,k*pow(max(1.-r,0.),1.3));}' })); o.rotation.x = -Math.PI / 2; o.renderOrder = 3; this.G.add(o); return o; });
  }
  atur(S, kamera) { // S: keadaan dari animasi.js
    this.G.visible = !!S; if (!S) return; gambar(this.x, this.jenis, S); this.t.needsUpdate = true; this.G.position.set(...S.pos); const k = this.kartu, s = S.skala ?? 1; const dx = kamera.position.x - S.pos[0], dz = kamera.position.z - S.pos[2], dy = kamera.position.y - S.pos[1] - 1.2; k.rotation.order = 'YXZ'; k.rotation.y = S.yaw ?? Math.atan2(dx, dz); k.rotation.x = -klem(Math.atan2(dy, Math.hypot(dx, dz)) * .45, -.12, .5); k.scale.setScalar(s); this.bayang.scale.setScalar(s);
    [S.kakiKi, S.kakiKa].forEach((f, i) => { const o = this.kontak[i], a = k.rotation.y, X = (f[0] + f[3] * 18) * M * s; o.position.set(Math.cos(a) * X, .012, -Math.sin(a) * X); o.rotation.z = a; const n = klem(1 + f[1] / 90); o.material.uniforms.k.value = .85 * n; o.scale.setScalar(s * (1.35 - .35 * n)); });
  }
}
export { M as METER, gambar, KW, KH, SK };
