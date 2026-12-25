/* Nạp cả bộ level raw vào js/default-levels.js. Dùng: node tools/gen_default_levels.js <thư mục level_XXXX.json> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => /^level_\d+\.json$/.test(f)).sort();
const arr = files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
fs.writeFileSync(path.join(__dirname, '..', 'js', 'default-levels.js'), 'const DEFAULT_LEVELS=' + JSON.stringify(arr) + ';\n');
console.log('Đã ghi', arr.length, 'level');
