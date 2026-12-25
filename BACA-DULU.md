# Scene Borobudur — three.js r160 (0,0–22,3 dtk VO, 670 frame, 1080x1920, 30 fps)

## Menjalankan
- Pratinjau tanpa instal: buka `borobudur-satu-file.html` di Chrome pada komputer ber-GPU.
- Uji cepat: `npm install && npm run uji` -> folder `uji/`. Set `CHROME=/path/chrome` bila Chrome tidak terdeteksi.
- Render penuh: `npm run render && bash gabung.sh` -> `borobudur.mp4` (VO `suara.wav` + subtitle Anton 64).
- GitHub Actions: salin isi folder ini ke repo, jalankan workflow `render-borobudur-scene` (14 job x 48 frame, lalu digabung otomatis).
- Cepat/ringan: `CEPAT=1` (MSAA 2, bayangan 2048), `VW=720`, `RESUME=1`. Punya GPU: `GPU=1`.

## Isi web/
| File | Isi |
|---|---|
| `dunia.js` | tanah, sawah, gunung, pohon, kelapa, rumput, plaza, umbul-umbul |
| `candi.js` | teras, relief, langkan + arca, tangga, stupa berlubang, stupa induk |
| `karakter.js` | rig 2D parametrik: wajah, IK lengan/kaki, kostum, bayangan |
| `animasi.js` | pose dan ekspresi per detik, dikunci ke kata VO |
| `kamera.js` | 7 shot: posisi, target, fov, roll |
| `langit.js` | langit, awan volumetrik, matahari, bayangan |
| `efek.js` | daun, debu, abu, asap kawah, burung |
| `pasca.js` | AO, bloom, DOF, tonemap, grading |
| `bahan.js`, `tekstur.js`, `util.js` | material, tekstur prosedural, alat geometri |

Antarmuka sama dengan pipeline lama: `window.ready`, `window.renderFrame(f)`, canvas `#c`.

## Mengubah
- Ekspresi: `wajah([[detik, 'nama', durasi], ...], t)` di `animasi.js`. Nama: tenang, senang, girang, kaget, takjub, curiga, bangga, sedih, serius, bicara.
- Kamera: angka di `SHOT` (`kamera.js`). Warna dan kontras: `gabung` dan `PAJANAN` di `pasca.js`. Arah matahari: `ARAH_MATAHARI` di `langit.js`.
- Material baru dengan `onBeforeCompile` WAJIB punya `customProgramCacheKey` sendiri; tanpa itu three.js diam-diam memakai shader material lain.

Aset: `mossy_rock`, `leafy_grass` (Poly Haven, CC0), three.js (MIT), Anton (OFL).
