// main.js — merakit scene. window.renderFrame(f) menggambar frame ke-f secara deterministik (30 fps, 2040 frame).
import * as T from './lib/three.module.js';
import { U, KABUT } from './bahan.js';
import { buatTekstur } from './tekstur.js';
import { buatLangit, buatCahaya } from './langit.js';
import { buatDunia } from './dunia.js';
import { buatCandi } from './candi.js';
import { Tokoh, Kerumunan } from './karakter.js';
import { tokohPada, duniaPada } from './animasi.js';
import { kameraPada, SHOT, SHOT2, FPS, FRAME, DURASI } from './kamera.js';
import { buatProperti } from './properti.js';
import { buatEfek } from './efek.js';
import { buatPasca, PAJANAN } from './pasca.js';

async function mulai() {
  const arg = new URLSearchParams(location.search), W = Math.round(+(arg.get('w') || window.LEBAR || 1080) / 4) * 4, H = Math.round(W * 16 / 9 / 4) * 4, kanvas = document.getElementById('c'); kanvas.width = W; kanvas.height = H;
  const r = new T.WebGLRenderer({ canvas: kanvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false;
  const adegan = new T.Scene(); adegan.fog = new T.Fog(KABUT, 45, 1150); const kam = new T.PerspectiveCamera(50, W / H, .15, 4000);
  const catat = m => { window.kabar?.(m); }; catat('tekstur…'); const tex = await buatTekstur(); U.derau.value = tex.derau;
  catat('awan…'); const langit = buatLangit(r, adegan), cahaya = buatCahaya(adegan); catat('dunia…'); const { kawah, atur, bibit } = buatDunia(adegan, tex); catat('candi…'); const candi = buatCandi(adegan, tex);
  const properti = await buatProperti(adegan, tex, bibit), tokoh = Object.fromEntries(['hero', 'warga', 'raffles', 'cornelius', 'pekerja', 'pemugar'].map(n => [n, new Tokoh(adegan, n, PAJANAN)])), ramai = new Kerumunan(adegan, PAJANAN), efek = buatEfek(adegan, tex, kawah), pasca = buatPasca(r, W, H);
  window.renderFrame = f => {
    const t = f / FPS, K = window.UJI || kameraPada(t), S = K.S; U.waktu.value = t; kam.position.set(...K.pos); kam.up.set(Math.sin(K.roll), Math.cos(K.roll), 0); kam.fov = K.fov; kam.lookAt(...K.lihat); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
    const P = tokohPada(t), W = duniaPada(t), ada = Object.keys(tokoh).filter(n => P[n]).map(n => P[n]); for (const n in tokoh) tokoh[n].atur(P[n], kam); ramai.atur(P.kerumunan, kam); atur(W); properti(W); cahaya.fokus(S.fokus, S.R); langit.set(t); candi.userData.atur(K.pos[1]); candi.visible = W.bukit < .97; efek(t, kam, ada[0]?.pos[1] ?? K.pos[1] - 2.4, ada.map(q => new T.Vector3(q.pos[0], q.pos[1] + 1.6, q.pos[2])), W);
    const o = (P[S.f] || ada[0])?.pos, z = o ? kam.position.distanceTo(new T.Vector3(o[0], o[1] + 1.5, o[2])) : 20;
    r.info.reset(); pasca(adegan, kam, { fokus: z, tajam: S.tajam ? .55 * S.tajam : 0 });
  };
  window.ADEGAN = adegan; window.INFO = { FRAME, FPS, DURASI, SHOT, SHOT2, r }; catat(''); window.ready = true;
  if (!arg.has('w') && !window.TANPA_PUTAR) { let a = null; const main = n => { a ??= n; window.renderFrame(((n - a) / 1000 * FPS) % FRAME); requestAnimationFrame(main); }; requestAnimationFrame(main); }   // pratinjau langsung di peramban ber-GPU
}
mulai().catch(e => { window.err = String(e.stack || e); console.log('ERR ' + window.err); window.kabar?.('Gagal: ' + e.message); });
