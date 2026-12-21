// Quét thư mục Art/Catedrop/Cards và cập nhật 2 file dữ liệu của tool:
//   js/art-manifest.js : "<id nhóm>/<số ảnh>" -> đường dẫn ảnh
//   js/catalog.js      : danh mục chủ đề [id, tên, [các số ảnh]]  (chủ đề mới được THÊM vào, chủ đề cũ giữ nguyên tên)
//
// Thêm chủ đề mới:
//   1. Tạo thư mục  Art/Catedrop/Cards/<ID>_<Tên_chủ_đề>/   (ID là số, chưa trùng; vd 2001_Dim_Sum)
//   2. Bỏ ảnh vào, đặt tên  <Tên>_00.png, <Tên>_01.png, <Tên>_02.png …  (số cuối tên file = số ảnh/variant)
//   3. Chạy:  node tools/build_art_manifest.js     rồi    node build.js   (nếu dùng bản dist)
//   4. Tải lại trang (Ctrl+F5): chủ đề tìm được ở ô 🔎 và mọi ảnh của nó hiện trong Bảng vẽ thẻ.
// Chạy với --check để chỉ in kết quả, không ghi file.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const cardsDir = path.join(root, 'Art', 'Catedrop', 'Cards');
const check = process.argv.includes('--check');
if (!fs.existsSync(cardsDir)) { console.error('Không thấy thư mục ' + cardsDir); process.exit(1); }

const manifest = {}, found = new Map();   // id -> {name, variants:Set}
for (const d of fs.readdirSync(cardsDir, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const m = /^(-?\d+)_(.+)$/.exec(d.name);
  if (!m) { console.warn('Bỏ qua thư mục không đúng dạng <ID>_<Tên>: ' + d.name); continue; }
  const id = +m[1], name = m[2].replace(/_/g, ' ');
  const e = found.get(id) || { name, variants: new Set() };
  for (const f of fs.readdirSync(path.join(cardsDir, d.name))) {
    const fm = /_(\d+)\.(png|webp|jpe?g)$/i.exec(f);
    if (!fm) continue;
    const v = parseInt(fm[1], 10);
    manifest[id + '/' + v] = 'Art/Catedrop/Cards/' + d.name + '/' + f;
    e.variants.add(v);
  }
  if (e.variants.size) found.set(id, e);
}

// --- catalog: giữ nguyên chủ đề cũ, thêm chủ đề/ảnh mới ---
const cf = path.join(root, 'js', 'catalog.js');
const catalog = eval(fs.readFileSync(cf, 'utf8').replace(/^[\s\S]*?const CATALOG/, 'var CATALOG') + ';CATALOG');
const byId = new Map(catalog.map(c => [c[0], c]));
let newCats = 0, newVars = 0;
found.forEach((e, id) => {
  const c = byId.get(id);
  if (!c) { catalog.push([id, e.name, [...e.variants].sort((a, b) => a - b)]); newCats++; return; }
  e.variants.forEach(v => { if (!c[2].includes(v)) { c[2].push(v); newVars++; } });
  c[2].sort((a, b) => a - b);
});
catalog.sort((a, b) => a[1].localeCompare(b[1]) || a[0] - b[0]);

console.log(`Art: ${found.size} chủ đề, ${Object.keys(manifest).length} ảnh · catalog: +${newCats} chủ đề mới, +${newVars} ảnh mới vào chủ đề cũ`);
if (check) process.exit(0);
const keys = Object.keys(manifest).sort((a, b) => { const [ca, va] = a.split('/').map(Number), [cb, vb] = b.split('/').map(Number); return ca - cb || va - vb; });
const sorted = {}; keys.forEach(k => sorted[k] = manifest[k]);
fs.writeFileSync(path.join(root, 'js', 'art-manifest.js'), '/* Generated card-art lookup: category/variant -> Art path. */\nconst ART_MANIFEST=' + JSON.stringify(sorted) + ';\n');
fs.writeFileSync(cf, '/* Tự sinh bởi tools/build_catalog.js / tools/build_art_manifest.js – danh mục chủ đề Catedrop: [id, tên, [các số ảnh]] */\nconst CATALOG=' + JSON.stringify(catalog) + ';\n');
console.log('Đã ghi js/art-manifest.js và js/catalog.js');
