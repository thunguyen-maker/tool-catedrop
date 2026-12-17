// Tạo js/catalog.js: danh mục chủ đề của Catedrop (id, tên, các ảnh có sẵn).
// Chạy:  node tools/build_catalog.js "<thư mục levels_out/levels_out>"
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Thiếu đường dẫn thư mục levels_out'); process.exit(1); }
const cardsDir = path.join(__dirname, '..', 'assets', 'cards');
const names = {};
for (const f of fs.readdirSync(path.join(dir, 'levels'))) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, 'levels', f), 'utf8'));
  [...j.board_top_down.flat(), ...j.reserve_columns.flat()].forEach(x => { if (x.category != null && x.name && !names[x.category]) names[x.category] = x.name; });
}
const cat = [];
for (const d of fs.readdirSync(cardsDir)) {
  const vs = fs.readdirSync(path.join(cardsDir, d)).filter(f => /^\d+\.webp$/.test(f)).map(f => parseInt(f)).sort((a, b) => a - b);
  if (!vs.length) continue;
  cat.push([+d, names[d] || ('Nhóm ' + d), vs]);
}
cat.sort((a, b) => a[1].localeCompare(b[1]) || a[0] - b[0]);
const named = cat.filter(c => names[c[0]]).length;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'catalog.js'),
  '/* Tự sinh bởi tools/build_catalog.js – danh mục chủ đề Catedrop: [id, tên, [các số ảnh]] */\nconst CATALOG=' + JSON.stringify(cat) + ';\n');
console.log(`OK ${cat.length} chủ đề (${named} có tên từ data), ${cat.reduce((s, c) => s + c[2].length, 0)} ảnh`);
