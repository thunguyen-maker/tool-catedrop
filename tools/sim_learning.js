/* Mô phỏng "người chơi biết học" theo ĐÚNG luật của tool (solver.js / play.js: ô chờ, kéo sang ô trống, hoán đổi thẻ úp, băng, khóa, thẻ bí ẩn).
 * Mỗi lần thua, người chơi nhớ mọi thẻ đã lật ra; lần sau lập kế hoạch dựa trên những thẻ đã biết (thẻ úp chưa thấy = ẩn).
 * Số lượt đi lấy từ move_count trong Levels/level_XXXX.json (đã set = "Rất khó").
 * Dùng: node tools/sim_learning.js <từ> <đến> [maxAttempts=10] [beam=24] [depth=6] */
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.resolve(__dirname, '..');
const IS_MAIN = require.main === module;
const [A, B, MAXA, BW, DEPTH] = [+process.argv[2] || 1, +process.argv[3] || 200, +process.argv[4] || 10, +process.argv[5] || 24, +process.argv[6] || 6];
const noop = () => {};
const ctx = { location: { search: '', href: '', pathname: '/' }, localStorage: { getItem() { return null; }, setItem: noop }, console, Math, Date, setTimeout,
  document: { addEventListener: noop, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; } } };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['art-manifest', 'constants', 'elements', 'catalog', 'catedrop']) {
  try { vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), ctx, { filename: f }); } catch (e) { if (f !== 'elements') console.error('load fail', f, e.message); }
}
vm.runInContext("var hasKey=t=>!!t&&t.key!==undefined&&t.key!==null&&t.key!=='';", ctx);
const G = vm.runInContext('({COLS,TCOL,VIS,MAX_ACTIVE,visOf,neighborCells,iceLeft,lockIdx,hasKey,catedropToLevel})', ctx);
const { COLS, TCOL, MAX_ACTIVE, visOf, neighborCells, iceLeft, lockIdx, hasKey, catedropToLevel } = G;

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// thẻ: {id, t: chủ đề (-1 = không có), k: 0 thường / 1 bí ẩn / 2 băng / 3 khóa, p: tham số}
function build(j) {
  const L = j.board_top_down ? catedropToLevel(j) : (j.hiddenRows === undefined ? Object.assign(j, { hiddenRows: (j.layout || {}).hiddenRows || 0 }) : j);
  const idx = new Map(L.topics.map((t, i) => [t.id, i]));
  let id = 0;
  const cols = L.columns.map((c) => c.cards.map((k) => {
    const t = idx.has(k.topic) ? idx.get(k.topic) : -1;
    const o = { id: id++, t, k: 0, p: 0 };
    if (k.element === 'mystery') o.k = 1; else if (k.element === 'ice') { o.k = 2; o.p = iceLeft(k); } else if (k.element === 'lock') { o.k = 3; o.p = lockIdx(k.color); }
    return o;
  }));
  const need = L.topics.map((t) => t.required);
  const keyOf = L.topics.map((t) => (hasKey(t) ? lockIdx(t.key) : -1));
  return { L, cols, need, keyOf, nTopics: L.topics.length, maxSlots: L.waitSlots + (+process.env.ADS === 0 ? 0 : L.adSlots), baseSlots: L.waitSlots, moves: L.moves, total: cols.reduce((s, c) => s + c.length, 0) };
}

const clone = (S) => ({ cols: S.cols.map((c) => c.slice()), slots: S.slots.slice(), prog: S.prog.slice() });
function actives(M, S) { const a = []; for (let i = 0; i < M.nTopics && a.length < MAX_ACTIVE; i++) if (S.prog[i] < M.need[i]) a.push(i); return a; }
const isDone = (M, S) => S.prog.every((v, i) => v >= M.need[i]);

function tickIce(S) {
  for (let c = 0; c < COLS; c++) { const r = S.cols[c]; for (let j = Math.max(0, r.length - visOf(c)); j < r.length; j++) if (r[j].k === 2) { const n = r[j].p - 1; r[j] = n <= 0 ? { ...r[j], k: 0, p: 0 } : { ...r[j], p: n }; } }
}
function scoreTopic(M, S, t) {
  S.prog[t]++;
  if (M.keyOf[t] >= 0 && S.prog[t] === M.need[t]) for (const r of S.cols) for (let j = 0; j < r.length; j++) if (r[j].k === 3 && r[j].p === M.keyOf[t]) r[j] = { ...r[j], k: 0, p: 0 };
}
function revealNeighbors(S, c, j) {
  neighborCells(c, j, (cc) => S.cols[cc].length).forEach(([cc, jj]) => { if (S.cols[cc][jj].k === 1) S.cols[cc][jj] = { ...S.cols[cc][jj], k: 0 }; });
}
// mọi nước đi hợp lệ: {n, f(S)}
function moves(M, S) {
  const out = [], a = actives(M, S);
  S.slots.forEach((card, i) => { if (a.includes(card.t)) out.push({ n: 'slot→chủ đề', f: (X) => { X.slots.splice(i, 1); tickIce(X); scoreTopic(M, X, card.t); } }); });
  for (let c = 0; c < COLS; c++) {
    if (c === TCOL) continue;
    const r = S.cols[c];
    for (let j = Math.max(0, r.length - visOf(c)); j < r.length; j++) {
      const card = r[j]; if (card.k !== 0) continue;
      if (a.includes(card.t)) out.push({ n: 'thẻ→chủ đề', f: (X) => { revealNeighbors(X, c, j); tickIce(X); const x = X.cols[c].splice(j, 1)[0]; scoreTopic(M, X, x.t); } });
      if (S.slots.length < M.maxSlots) out.push({ n: 'thẻ→ô chờ', f: (X) => { revealNeighbors(X, c, j); const x = X.cols[c].splice(j, 1)[0]; tickIce(X); X.slots.push(x); } });
      if (r.length > visOf(c)) for (let c2 = 0; c2 < COLS; c2++) if (c2 !== c && c2 !== TCOL && S.cols[c2].length < visOf(c2))
        out.push({ n: 'thẻ→ô trống', f: (X) => { revealNeighbors(X, c, j); tickIce(X); const x = X.cols[c].splice(j, 1)[0]; X.cols[c2].unshift(x); } });
      const hidden = r.length - visOf(c);
      if (hidden > 0) out.push({ n: 'hoán đổi', f: (X) => { tickIce(X); const t = hidden - 1; [X.cols[c][t], X.cols[c][j]] = [X.cols[c][j], X.cols[c][t]]; } });
    }
  }
  return out;
}
const apply = (M, S, m) => { const X = clone(S); m.f(X); return X; };

// góc nhìn của người chơi: thẻ chưa từng thấy → chủ đề ẩn (-1)
function view(S, seen) {
  const V = clone(S);
  V.cols = V.cols.map((r) => r.map((x) => (seen.has(x.id) ? x : { ...x, t: -1 })));
  return V;
}
let EXPLORE = 14;
function evalState(M, S, seen) {
  let v = 0;
  const a = actives(M, S);
  for (let i = 0; i < M.nTopics; i++) v += 100 * Math.min(S.prog[i], M.need[i]) + (S.prog[i] >= M.need[i] ? 40 : 0);
  v -= 5 * S.slots.length;
  for (const s of S.slots) if (a.includes(s.t)) v += 6;
  for (let c = 0; c < COLS; c++) { const r = S.cols[c]; for (let j = Math.max(0, r.length - visOf(c)); j < r.length; j++) if (a.includes(r[j].t)) v += 3; else if (seen && !seen.has(r[j].id)) v += EXPLORE;
    // thẻ úp đã biết khớp chủ đề đang mở: càng gần mặt bàn càng đáng giá (khuyến khích đào xuống)
    const hid = r.length - visOf(c);
    for (let j = 0; j < hid; j++) if (a.includes(r[j].t)) v += Math.max(1, 9 - (hid - 1 - j));
  }
  return v;
}
const keyOf = (S) => S.cols.map((c) => c.map((x) => x.id + ':' + x.k + x.p).join(',')).join('|') + '#' + S.slots.map((x) => x.id).sort().join(',') + '#' + S.prog.join(',');
function choose(M, S, seen, RAND, noise, tabu) {
  const V = view(S, seen);
  let beam = [{ S: V, first: null, v: 0 }], best = null;
  for (let d = 0; d < DEPTH; d++) {
    const next = [];
    for (const n of beam) for (const m of moves(M, n.S)) {
      const X = apply(M, n.S, m);
      if (isDone(M, X)) return n.first || m;
      if (d === 0 && tabu && tabu.has(keyOf(X))) continue; // không quay lại trạng thái đã đi qua
      if (!moves(M, X).length) continue; // ngõ cụt
      next.push({ S: X, first: n.first || m, v: evalState(M, X, seen) - d * 0.4 + (d === 0 ? RAND() * noise : 0) });
    }
    if (!next.length) break;
    next.sort((x, y) => y.v - x.v); beam = next.slice(0, BW);
    if (!best || beam[0].v > best.v) best = beam[0];
  }
  if (best) return best.first;
  const all = moves(M, V); return all.length ? all[Math.floor(RAND() * all.length)] : null;
}
function attempt(M, seen, RAND, noise) {
  let S = { cols: M.cols.map((c) => c.slice()), slots: [], prog: M.need.map(() => 0) };
  let budget = M.moves, used = 0; const tabu = new Set();
  const sum = () => S.prog.reduce((x, y) => x + y, 0);
  const mark = () => { for (let c = 0; c < COLS; c++) { const r = S.cols[c]; for (let j = Math.max(0, r.length - visOf(c)); j < r.length; j++) if (r[j].k !== 1) seen.add(r[j].id); } for (const s of S.slots) seen.add(s.id); };
  mark();
  while (true) {
    if (isDone(M, S)) return { win: true, used, prog: sum() };
    if (budget <= 0) return { win: false, why: 'hết lượt', used, prog: sum() };
    tabu.add(keyOf(S));
    const m = choose(M, S, seen, RAND, noise, tabu);
    if (!m) return { win: false, why: 'bế tắc', used, prog: sum() };
    S = apply(M, S, m); budget--; used++; mark();
  }
}

if (IS_MAIN) {
const LIST = process.env.LEVELS ? process.env.LEVELS.split(',').map(Number) : null;
const LADDER = [1, 1.1, 1.25, 1.5, 2, 2.5, 3];           // mức nâng lượt tự động (tối đa x3)
for (let n = A; n <= B; n++) {
  if (LIST && !LIST.includes(n)) continue;
  const f = path.join(root, 'Levels', 'level_' + String(n).padStart(4, '0') + '.json');
  if (!fs.existsSync(f)) continue;
  const M = build(JSON.parse(fs.readFileSync(f, 'utf8')));
  const base = M.moves, need = M.need.reduce((x, y) => x + y, 0);
  const seen = new Set(), log = [], t0 = Date.now();
  let total = 0, won = null;
  for (const mult of LADDER) {
    M.moves = Math.ceil(base * mult);
    const tries = mult === 1 ? MAXA : 3;
    for (let a = 1; a <= tries && !won; a++) {
      total++;
      const r = attempt(M, seen, rng(n * 131 + total * 17), total === 1 ? 20 : 15);
      log.push([total, 'x' + mult, M.moves, r.win ? 'thắng' : r.why, r.prog + '/' + need, r.used]);
      if (r.win) won = { mult, moves: M.moves, attempts: total, usedMoves: r.used, triesAtLevel: a };
    }
    if (won) break;
  }
  console.log(JSON.stringify({ level: n, base, cards: M.total, won, total, sec: +((Date.now() - t0) / 1000).toFixed(1), log }));
}
}
module.exports = { build, attempt, rng, ctx, G };
