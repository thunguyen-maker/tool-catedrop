/* Đổi level định dạng tool (card-sort-level/1) về định dạng gốc Catedrop (như Levels/level_0021.json).
 * Dùng: node tools/tool_to_catedrop.js <thư mục> <từ> <đến> [thư mục level gốc để lấy các trường meta]
 * Chỉ đổi cấu trúc: dữ liệu thẻ / chủ đề / số lượt giữ nguyên (moves -> move_count). */
const fs = require('fs'), path = require('path');
const [dir, A, B, metaDir] = [process.argv[2], +process.argv[3] || 1, +process.argv[4] || 20, process.argv[5] || path.join(__dirname, '..', 'Levels')];
const COLS = 5, TCOL = 2, VIS = 4;

function catOf(topicId) { return +String(topicId).replace(/^c/, ''); }
function variantOf(k) { const m = /^img:(-?\d+)\/(\d+)$/.exec(k.icon || ''); if (m) return +m[2]; const a = /_(\d+)\.png$/.exec(k.art || ''); return a ? +a[1] : 0; }
function toRaw(j, n) {
  const T = j.topics, tById = new Map(T.map((t) => [t.id, t]));
  // thư mục ảnh của từng chủ đề: lấy từ ảnh thẻ bất kỳ của chủ đề đó
  const artDir = new Map();
  j.columns.forEach((c) => c.cards.forEach((k) => { if (k.art && !artDir.has(k.topic)) artDir.set(k.topic, k.art.replace(/_\d+\.png$/, '')); }));
  const collectorArt = (t) => (artDir.has(t.id) ? artDir.get(t.id) + '_00.png' : undefined);
  const cardObj = (id, k) => {
    const t = tById.get(k.topic) || { name: k.topic };
    let flag = 0, extra = 0;
    if (k.element === 'mystery') flag = 1; else if (k.element === 'ice') { flag = 2; extra = +k.count || 3; } else if (k.element === 'lock') { flag = 3; extra = +k.color || 0; }
    const o = { id, type: 'card', category: catOf(k.topic), name: t.name, variant: variantOf(k), flag, extra };
    if (k.art) o.art = k.art;
    return o;
  };
  const collObj = (id, t) => {
    const key = t.key !== undefined && t.key !== null && t.key !== '';
    const o = { id, type: 'collector', category: catOf(t.id), name: t.name, need: t.required, flag: key ? 4 : 0, extra: key ? +t.key || 0 : 0 };
    const a = collectorArt(t); if (a) o.art = a;
    return o;
  };
  const maxRes = Math.max(0, ...j.columns.map((c) => Math.max(0, c.cards.length - VIS)));
  const step = Math.max(29, maxRes + 1);
  const board = Array.from({ length: VIS }, () => Array(COLS).fill(null));
  const reserve = Array.from({ length: COLS }, () => []);
  for (let c = 0; c < COLS; c++) {
    const idBase = 1 + step * c;
    if (c === TCOL) {
      for (let r = 0; r < 3; r++) if (T[r]) board[r][c] = collObj(4 * (c + 1) - r, T[r]);
      board[3][c] = { id: 4 * (c + 1) - 3, type: 'lock', flag: 0, extra: 0 };
      T.slice(3).forEach((t, i) => reserve[c].push(collObj(idBase + i, t)));
      continue;
    }
    const cards = (j.columns[c] || { cards: [] }).cards, hid = Math.max(0, cards.length - VIS);
    const vis = cards.slice(hid), top = VIS - vis.length;
    vis.forEach((k, i) => { const r = top + i; board[r][c] = cardObj(4 * (c + 1) - r, k); });
    // thẻ úp lưu trên -> dưới theo hướng game: ngược với mảng của tool
    cards.slice(0, hid).reverse().forEach((k, i) => reserve[c].push(cardObj(idBase + i, k)));
  }
  // meta
  const mf = path.join(metaDir, 'level_' + String(n).padStart(4, '0') + '.json');
  let meta = {};
  try { const o = JSON.parse(fs.readFileSync(mf, 'utf8')); meta = { content_id: o.content_id, star_count: o.star_count, move_warn_count: o.move_warn_count, tutorial_id: o.tutorial_id, clear_coin_count: o.clear_coin_count, is_repeat: o.is_repeat }; } catch (e) { /* mặc định */ }
  const allCards = [...board.flat(), ...reserve.flat()].filter((x) => x && x.type === 'card');
  const cats = new Set(allCards.map((x) => x.category)); T.forEach((t) => cats.add(catOf(t.id)));
  const cnt = {}; allCards.forEach((x) => { cnt[x.category] = (cnt[x.category] || 0) + 1; });
  const balanced = T.every((t) => cnt[catOf(t.id)] === t.required);
  return {
    order: n, stage_id: n, content_id: meta.content_id ?? 347000 + n, cols: COLS, rows: VIS,
    move_count: j.moves, star_count: meta.star_count ?? 7, move_warn_count: meta.move_warn_count ?? 10,
    tutorial_id: meta.tutorial_id ?? 0, clear_coin_count: meta.clear_coin_count ?? 20, is_repeat: meta.is_repeat ?? 0,
    board_top_down: board, reserve_columns: reserve,
    summary: {
      board_cards: board.flat().filter((x) => x && x.type === 'card').length,
      reserve_cards: reserve.flat().length,
      collectors: [2, 1, 0].filter((r) => board[r][TCOL]).map((r) => ({ category: board[r][TCOL].category, name: board[r][TCOL].name, need: board[r][TCOL].need })),
      distinct_categories: cats.size, collector_balanced: balanced,
    },
  };
}
module.exports = { toRaw };
if (require.main === module) {
  for (let n = A; n <= B; n++) {
    const f = path.join(dir, 'level_' + String(n).padStart(4, '0') + '.json');
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (j.board_top_down) { console.log(n, 'đã là định dạng gốc, bỏ qua'); continue; }
    fs.writeFileSync(f, JSON.stringify(toRaw(j, n), null, 1) + '\n');
    console.log(n, 'OK');
  }
}
