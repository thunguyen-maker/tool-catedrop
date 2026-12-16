// Gộp index.html + css/ + js/ thành 1 file duy nhất: dist/level-editor.html
// Chạy:  node build.js
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${read(f)}</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n/* ---- ${f} ---- */\n${read(f)}</script>`);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'level-editor.html'), html);
console.log('OK -> dist/level-editor.html (' + Math.round(html.length / 1024) + ' KB)');
