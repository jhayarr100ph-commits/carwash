import fs from 'node:fs'; import { createHash } from 'node:crypto';
const r = f => fs.readFileSync('src/' + f, 'utf8'), b = f => fs.readFileSync('src/' + f).toString('base64');
const files = {
  '/': { type: 'text/html; charset=utf-8', body: r('index.html') }, '/app.js': { type: 'text/javascript; charset=utf-8', body: r('app.js') }, '/style.css': { type: 'text/css; charset=utf-8', body: r('style.css') },
  '/icon-192.png': { type: 'image/png', b64: 1, body: b('icon-192.png') }, '/icon-512.png': { type: 'image/png', b64: 1, body: b('icon-512.png') },
  '/manifest.webmanifest': { type: 'application/manifest+json', body: JSON.stringify({ name: 'Lola\'s Ledger', short_name: 'Lola', start_url: '/', display: 'standalone', background_color: '#eff2f7', theme_color: '#173f8a', icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }) },
};
const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16);
fs.writeFileSync('src/assets.js', 'export default ' + JSON.stringify({ version, files }));
