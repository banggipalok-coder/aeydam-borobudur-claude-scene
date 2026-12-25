# Borobudur full — three.js r160 (68 dtk = VO 66,27 dtk + penutup, 2040 frame, 1080x1920, 30 fps)

## Menjalankan
- GitHub Actions: salin isi folder ke repo, jalankan `render-borobudur-scene` (20 job x 102 frame, lalu digabung otomatis jadi `borobudur.mp4`).
- Lokal: `npm install && npm run render && bash gabung.sh`. Lanjut setelah terputus: `RESUME=1`. Uji ringan: `npm run uji`.
- Pratinjau: buka `borobudur-satu-file.html` di Chrome pada komputer ber-GPU.
- Musik/SFX: campur dengan `mix.py` Anda, lalu `SUARA=mix.wav bash gabung.sh`. Bawaan: hanya VO (`suara.wav`).
- `npm run periksa` (tanpa render, beberapa detik): geser telapak, kaki di bawah lantai, kepala/kaki keluar frame, subtitle menimpa wajah/torso. Jalankan setiap habis mengubah kamera atau animasi.
  "Raffles, low angle" memang dilaporkan: kaki dan badan bawahnya tertutup meja, subtitle jatuh di meja.

## Yang berubah dari paket pertama
- Babak 1 (0–19,41 dtk): pose dan urutan shot sama; waktunya dipetakan per kata ke VO final (`PETA` di `animasi.js`). Kamera hook, close-up, aerial, dan crane disetel ulang; Gunung lebih tinggi dan digeser ke tengah.
- Babak 2 (19,41–68 dtk): `babak2()` dan `duniaPada()` di `animasi.js`, `SHOT2` di `kamera.js`. Waktu di sana = detik VO final.
- File baru: `web/properti.js` (tenda, meja peta, penebangan, galian, tembok + derek pemugaran, spanduk). `web/font/` untuk teks di papan dan spanduk. `periksa.mjs`.
- Tokoh baru di `karakter.js`: raffles, cornelius, pekerja (6 varian), pemugar; kelas `Kerumunan` untuk 200 pekerja.
- Gundukan ada di `dunia.js` (`tinggiBukit`, `buatBukit`); 0 = candi terbuka, 1 = terkubur.

## Library dan aset
three.js r160 (MIT, sudah di `web/lib`), font Anton (OFL), foto `mossy_rock` dan `leafy_grass` (Poly Haven, CC0). Semuanya sudah ada di paket pertama; tidak ada unduhan aset baru. npm hanya memasang `playwright-core` (render) dan `esbuild` (opsional, untuk membuat ulang versi satu file).

Catatan kode: material baru dengan `onBeforeCompile` wajib punya `customProgramCacheKey` sendiri. Jangan menaruh komentar `//` di tengah baris panjang.
