// node buat-satu-file.mjs -> borobudur-satu-file.html (klik dua kali, langsung jalan). Butuh: npm i esbuild
import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['web/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022' }); let js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const T = process.env.TEX || 'web/tex', g = Object.fromEntries(['mossy_rock', 'leafy_grass'].map(n => [n, 'data:image/jpeg;base64,' + fs.readFileSync(`${T}/${n}.jpg`).toString('base64')]));
g.Anton = 'data:font/ttf;base64,' + fs.readFileSync('web/font/Anton-Regular.ttf').toString('base64');
const h = fs.readFileSync('web/index.html', 'utf8').replace('<script type="module" src="main.js"></script>', () => `<script>window.GAMBAR=${JSON.stringify(g)}</script><script>${js}</script>`); fs.writeFileSync('borobudur-satu-file.html', h); console.log((h.length / 1e6).toFixed(1) + ' MB');
