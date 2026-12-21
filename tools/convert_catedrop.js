// Đổi level gốc của Catedrop (levels_out/levels/level_XXXX.json) sang định dạng của tool này.
// Chạy:  node tools/convert_catedrop.js "<thư mục levels_out/levels_out>" [từ] [đến]
// Ra:    levels/catedrop_<từ>-<đến>.json  (dùng nút Nhập trong tool)
//
// Quy ước đổi:
//  - board_top_down: 4 hàng x 5 cột. Cột giữa: 3 ô collector (chủ đề) + 1 ô "lock" (= ô free xem quảng cáo).
//  - reserve_columns[c]: thẻ úp của cột c (trên -> dưới), nằm phía trên các thẻ trên bàn.
//    reserve_columns[2]: các collector xếp hàng chờ (chủ đề #4, #5...).
//  - card{category,variant} -> icon "img:<category>/<variant>" (ảnh assets/cards/<category>/<variant>.webp).
//  - flag = GimmickType: card 1 -> "mystery" (thẻ "?"), 2 -> "ice" (count = extra), 3 -> "lock" (color = extra);
//    collector 4 -> chủ đề mang chìa (key = extra). collector need=0 -> bỏ qua.
//  - move_count gốc = 0 (không giới hạn) -> đặt số lượt = 2 x số thẻ.
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Thiếu đường dẫn thư mục levels_out'); process.exit(1); }
const files = fs.readdirSync(path.join(dir, 'levels')).filter(f => /^level_\d+\.json$/.test(f)).sort();
const from = +process.argv[3] || 1, to = +process.argv[4] || files.length;

const card = x => { const o = { topic: 'c' + x.category, icon: `img:${x.category}/${x.variant}` }; const f = +x.flag, e = +x.extra || 0;
  if (f === 1) o.element = 'mystery'; else if (f === 2) { o.element = 'ice'; o.count = Math.max(1, e || 3); } else if (f === 3) { o.element = 'lock'; o.color = e; }
  return o; };
const out = [];
for (let n = from; n <= to && n <= files.length; n++) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, 'levels', files[n - 1]), 'utf8'));
  const collectors = [];
  j.board_top_down.forEach(r => { const x = r[2]; if (x && x.type === 'collector') collectors.push(x); });
  (j.reserve_columns[2] || []).forEach(x => { if (x.type === 'collector') collectors.push(x); });
  const cardCounts = new Map(), cardNames = new Map();
  for (let c = 0; c < 5; c++) if (c !== 2) {
    const raw = [...(j.reserve_columns[c] || []), ...j.board_top_down.map(r => r[c])];
    raw.forEach(x => { if (x && x.type === 'card') { cardCounts.set(+x.category, (cardCounts.get(+x.category) || 0) + 1); if (!cardNames.has(+x.category)) cardNames.set(+x.category, x.name); } });
  }
  const seenTopics = new Set();
  const topics = collectors.map(c => {
    const n = cardCounts.get(+c.category) || 0;
    if (!n && !c.need) return null;
    const t = { id: 'c' + c.category, name: c.name, required: Math.max(1, +c.need || n) };
    if (+c.flag === 4) t.key = +c.extra || 0;
    seenTopics.add(+c.category); return t;
  }).filter(Boolean);
  cardCounts.forEach((n, category) => { if (!seenTopics.has(category)) topics.push({ id: 'c' + category, name: cardNames.get(category) || ('Category ' + category), required: n }); });
  const columns = [];
  let total = 0;
  for (let c = 0; c < 5; c++) {
    // Source JSON stores reserve top -> bottom; the bottom card is dealt first.
    const reserveTopDown = c === 2 ? [] : [...(j.reserve_columns[c] || [])].reverse();
    const cards = c === 2 ? [] : [...reserveTopDown, ...j.board_top_down.map(r => r[c])].filter(x => x && x.type === 'card').map(card);
    total += cards.length;
    columns.push({ column: c, faceDown: Math.max(0, cards.length - 4), cards });
  }
  out.push({
    level: n, name: `Catedrop ${n}`, moves: Math.max(30, total * 2), waitSlots: 3, adSlots: 2,
    layout: { columns: 5, visibleRows: 4, hiddenRows: Math.max(...columns.map(c => c.faceDown)), topicColumn: 2, topicRows: 3, cardOrder: 'top-to-bottom' },
    topics, columns
  });
}
fs.mkdirSync('levels', { recursive: true });
const name = `levels/catedrop_${from}-${Math.min(to, files.length)}.json`;
fs.writeFileSync(name, JSON.stringify({ game: 'card-sort', version: 1, levels: out }));
console.log(`OK ${out.length} level -> ${name} (${Math.round(fs.statSync(name).size / 1024)} KB)`);
