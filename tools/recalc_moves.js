/* Tính lại số lượt đề xuất cho các level trong 1 thư mục rồi ghi lại vào file.
 * Dùng: node tools/recalc_moves.js <thư mục> <từ> <đến>
 * Cách tính: nền = minMoves của solver (nếu giải được) hoặc số thẻ; "Rất khó" = max(nền+3, ceil(nền*1.05 + thẻ úp*0.1));
 * rồi cho bot biết học chơi thử, thua thì nâng lượt (x1.1, 1.25, 1.5, 2, 2.5, 3) → lượt đề xuất = mức bot thắng được. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const sim = require('./sim_learning.js');
const { ctx, G, build, attempt, rng } = sim;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'solver.js'), 'utf8'), ctx);
const solve = vm.runInContext('solve', ctx);
const [dir, A, B] = [process.argv[2], +process.argv[3] || 1, +process.argv[4] || 20];
const LADDER = [1, 1.1, 1.25, 1.5, 2, 2.5, 3];
const out = [];
for (let n = A; n <= B; n++) {
  const f = path.join(dir, 'level_' + String(n).padStart(4, '0') + '.json');
  if (!fs.existsSync(f)) continue;
  const text = fs.readFileSync(f, 'utf8'), j = JSON.parse(text), raw = !!j.board_top_down;
  const M = build(JSON.parse(text));
  const L = M.L; L.cols = L.cols || L.columns.map((c) => c.cards); L.hiddenRows = L.hiddenRows || (L.layout || {}).hiddenRows || 0;
  const oldMoves = raw ? +j.move_count : +j.moves;
  let r = { status: 'unknown' };
  for (const cap of [5000, 50000, 250000, 1000000]) { try { r = solve(L, cap); } catch (e) { r = { status: 'err' }; } if (r.status !== 'unknown') break; }
  const cards = M.total, hidden = L.cols.reduce((s, c, ci) => s + (ci === G.TCOL ? 0 : Math.max(0, c.length - G.visOf(ci))), 0);
  const solved = r.status === 'solved', base = solved ? r.minMoves : cards;
  const rk = Math.max(base + 3, Math.ceil(base * 1.05 + hidden * 0.1));
  const seen = new Set(); let total = 0, won = null; const need = M.need.reduce((x, y) => x + y, 0);
  for (const mult of LADDER) {
    M.moves = Math.ceil(rk * mult);
    for (let a = 1; a <= (mult === 1 ? 5 : 3) && !won; a++) {
      total++; const res = attempt(M, seen, rng(n * 131 + total * 17), total === 1 ? 20 : 15);
      if (res.win) won = { mult, moves: M.moves, attempts: total, used: res.used };
    }
    if (won) break;
  }
  const final = won ? won.moves : rk;
  const re = raw ? /"move_count"\s*:\s*\d+/ : /"moves"\s*:\s*\d+/;
  fs.writeFileSync(f, text.replace(re, raw ? '"move_count": ' + final : '"moves": ' + final));
  out.push({ level: n, định_dạng: raw ? 'gốc' : 'tool', thẻ: cards, thẻ_úp: hidden, minMoves: solved ? r.minMoves + (r.exact ? '' : '≈') : '-', lượt_cũ: oldMoves, rất_khó: rk, đề_xuất: final, nâng: won ? (won.mult === 1 ? 'không' : 'x' + won.mult) : 'KHÔNG THẮNG x3', lần_chơi: total });
  console.log(JSON.stringify(out[out.length - 1]));
}
