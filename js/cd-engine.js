/* Category Drop – rules engine, solver, bot and generator.
   Pure JS, no DOM. Works in browser (window.CD) and Node (module.exports). */
(function (G) {
  'use strict';

  const FIXED_GIMMICKS = new Set(['ice', 'lock', 'curtain']);
  const BLOCKING = new Set(['ice', 'lock', 'curtain', 'question']);
  const ADJ = { all: [[1, 0], [-1, 0], [0, 1], [0, -1]], lr: [[1, 0], [-1, 0]], ud: [[0, 1], [0, -1]] };
  const DEFAULT_RULES = { adjacency: 'all', missCostsMove: false, autoGather: true, moveLimit: true };

  // ---------- helpers
  const cloneCell = (x) => {
    if (!x || typeof x !== 'object') return x;
    const o = { ...x, g: x.g ? { ...x.g } : undefined };
    if (x.got) o.got = x.got.slice(); else delete o.got;
    return o;
  };
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function shuffle(a, rand) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- level <-> state
  function normCell(cell) {
    if (!cell || cell.t === 'empty') return null;
    const o = { t: cell.t };
    if (cell.c != null) o.c = cell.c;
    if (cell.v != null) o.v = cell.v;
    if (cell.t === 'cat') o.n = cell.n || 0;
    if (cell.g && cell.g.type !== 'shutter') o.g = { ...cell.g };
    return o;
  }

  function createState(level, rules) {
    const L = level;
    const caps = {};
    (L.categories || []).forEach((c) => { caps[c.key] = c.cap; });
    const grid = [], sh = {};
    for (let c = 0; c < L.cols; c++) {
      grid.push([]);
      for (let r = 0; r < L.rows; r++) {
        const cell = (L.board[c] || [])[r];
        if (cell && cell.g && cell.g.type === 'shutter') sh[c + ',' + r] = !!cell.g.open;
        grid[c].push(normCell(cell));
      }
    }
    const reserve = [];
    for (let c = 0; c < L.cols; c++) reserve.push(((L.reserve || [])[c] || []).filter((x) => x && x.t !== 'empty').map(normCell));
    const slots = (L.holding && L.holding.slots) || 0;
    const locked = (L.holding && L.holding.locked) || 0;
    const hold = [];
    for (let i = 0; i < slots; i++) hold.push(i >= slots - locked ? 'L' : null);
    // optional pre-filled holding cards (used by "edit mid-playtest" and for tutorial setups)
    ((L.holding && L.holding.start) || []).forEach((x) => { const i = hold.indexOf(null); if (i >= 0 && x && x.t === 'card') hold[i] = normCell(x); });
    const S = {
      cols: L.cols, rows: L.rows, grid, reserve, sh,
      dams: Array.from({ length: L.cols }, (_, c) => (L.dams || [])[c] || 0),
      hold, moves: L.moves || 0, used: 0, caps,
      rules: { ...DEFAULT_RULES, ...(L.rules || {}), ...(rules || {}) },
    };
    settle(S, []);
    return S;
  }

  function cloneState(S) {
    return {
      cols: S.cols, rows: S.rows,
      grid: S.grid.map((col) => col.map(cloneCell)),
      reserve: S.reserve.map((col) => col.map(cloneCell)),
      sh: { ...S.sh }, dams: S.dams.slice(), hold: S.hold.map(cloneCell),
      moves: S.moves, used: S.used, caps: S.caps, rules: S.rules, track: S.track,
    };
  }

  function stateKey(S) {
    const enc = (x) => (x == null ? '.' : x === 'L' ? 'L' : (x.t[0] + x.c + ':' + (x.n || 0) + (x.g ? x.g.type[0] + (x.g.n || '') + (x.g.color || '') : '')));
    let k = '';
    for (const col of S.grid) k += col.map(enc).join(',') + '|';
    k += S.reserve.map((r) => r.length).join(',') + '|' + S.dams.join(',') + '|';
    k += S.hold.map(enc).sort().join(',') + '|';
    for (const p in S.sh) k += S.sh[p] ? 'o' : 'x';
    return k;
  }

  // ---------- predicates
  const isShutter = (S, c, r) => S.sh[c + ',' + r] !== undefined;
  const shutClosed = (S, c, r) => S.sh[c + ',' + r] === false;
  function isFixed(S, c, r) {
    if (isShutter(S, c, r)) return true;
    const x = S.grid[c][r];
    return !!(x && (x.t === 'ad' || (x.g && FIXED_GIMMICKS.has(x.g.type))));
  }
  const cardBlocked = (x) => !!(x && x.g && BLOCKING.has(x.g.type));
  function catAccepts(S, c, r, card) {
    const x = S.grid[c][r];
    if (!x || x.t !== 'cat' || shutClosed(S, c, r)) return false;
    if (cardBlocked(x)) return false;
    if (x.g && x.g.type === 'rock' && x.g.n > 0) return false;
    if (x.n >= (S.caps[x.c] || 4)) return false;
    return card ? card.c === x.c : true;
  }
  function getSource(S, src) {
    if (src.z === 'h') { const x = S.hold[src.i]; return x && x !== 'L' ? x : null; }
    const x = S.grid[src.c][src.r];
    if (!x || x.t !== 'card' || cardBlocked(x) || shutClosed(S, src.c, src.r)) return null;
    return x;
  }

  // lowest empty board cell of every non-fixed segment (where a dropped card would come to rest)
  function emptyTargets(S) {
    const out = [];
    for (let c = 0; c < S.cols; c++) {
      let segLowestEmpty = -1;
      for (let r = 0; r <= S.rows; r++) {
        const boundary = r === S.rows || isFixed(S, c, r);
        if (boundary) {
          if (segLowestEmpty >= 0) out.push({ z: 'b', c, r: segLowestEmpty });
          segLowestEmpty = -1;
          if (r < S.rows && isShutter(S, c, r) && S.sh[c + ',' + r] && !S.grid[c][r]) out.push({ z: 'b', c, r });
          continue;
        }
        if (!S.grid[c][r]) segLowestEmpty = r;
      }
    }
    return out;
  }
  // where a card dropped at (c,r) actually lands, or null if not placeable
  function landingCell(S, c, r) {
    if (S.grid[c][r]) return null;
    if (isShutter(S, c, r)) return S.sh[c + ',' + r] ? { z: 'b', c, r } : null;
    if (isFixed(S, c, r)) return null;
    let rr = r;
    while (rr + 1 < S.rows && !isFixed(S, c, rr + 1) && !S.grid[c][rr + 1]) rr++;
    return { z: 'b', c, r: rr };
  }

  function legalMoves(S, opts) {
    opts = opts || {};
    const sources = [];
    S.hold.forEach((x, i) => { if (x && x !== 'L') sources.push({ z: 'h', i }); });
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) if (getSource(S, { z: 'b', c, r })) sources.push({ z: 'b', c, r });
    const cats = [];
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) if (catAccepts(S, c, r)) cats.push({ c, r, key: S.grid[c][r].c });
    const empties = emptyTargets(S);
    const holdEmpty = S.hold.indexOf(null);
    const moves = [];
    for (const src of sources) {
      const card = getSource(S, src);
      for (const k of cats) if (k.key === card.c) moves.push({ from: src, to: { z: 'cat', c: k.c, r: k.r } });
      if (src.z === 'b') {
        if (holdEmpty >= 0) moves.push({ from: src, to: { z: 'h', i: holdEmpty } });
        for (const e of empties) if (e.c !== src.c) moves.push({ from: src, to: e });
      } else if (!opts.noHoldToBoard) {
        for (const e of empties) moves.push({ from: src, to: e });
      }
    }
    return moves;
  }

  // ---------- applying moves
  function hitRock(S, ev) {
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) {
      const x = S.grid[c][r];
      if (x && x.t === 'cat' && x.g && x.g.type === 'rock' && x.g.n > 0) {
        x.g.n--; ev.push({ type: 'rock', c, r, n: x.g.n });
        if (x.g.n <= 0) delete x.g;
        return;
      }
    }
  }
  function absorb(S, c, r, card, ev) {
    const cat = S.grid[c][r];
    cat.n++;
    // playtest only (S.track): remember which picture went in, so the Category card can show it
    if (S.track) (cat.got || (cat.got = [])).push(card.v);
    ev.push({ type: 'absorb', c, r, key: cat.c, n: cat.n, v: card.v });
    if (card.g && card.g.type === 'hammer') hitRock(S, ev);
  }

  /** Try a move. Returns {ok, miss, events}. Mutates S. */
  function applyMove(S, mv) {
    const ev = [];
    const card = getSource(S, mv.from);
    if (!card) return { ok: false, events: ev };
    // resolve destination
    let to = mv.to;
    if (to.z === 'b' && S.grid[to.c][to.r] && S.grid[to.c][to.r].t === 'cat') to = { z: 'cat', c: to.c, r: to.r };
    if (to.z === 'cat') {
      const cat = S.grid[to.c][to.r];
      if (!catAccepts(S, to.c, to.r, null) || !cat || cat.c !== card.c) {
        if (cat && cat.t === 'cat' && cat.c !== card.c) {
          if (S.rules.missCostsMove && S.rules.moveLimit) { S.moves--; S.used++; }
          return { ok: false, miss: true, events: [{ type: 'miss', c: to.c, r: to.r }] };
        }
        return { ok: false, events: ev };
      }
    } else if (to.z === 'b') {
      const land = landingCell(S, to.c, to.r);
      if (!land) return { ok: false, events: ev };
      to = land;
    } else if (to.z === 'h') {
      if (S.hold[to.i] !== null) { const i = S.hold.indexOf(null); if (i < 0) return { ok: false, events: ev }; to = { z: 'h', i }; }
    }
    // remove from source
    if (mv.from.z === 'h') S.hold[mv.from.i] = null; else S.grid[mv.from.c][mv.from.r] = null;
    // place
    if (to.z === 'cat') absorb(S, to.c, to.r, card, ev);
    else if (to.z === 'h') { S.hold[to.i] = card; ev.push({ type: 'hold', i: to.i }); }
    else { S.grid[to.c][to.r] = card; ev.push({ type: 'place', c: to.c, r: to.r }); }
    if (S.rules.moveLimit) S.moves--;
    S.used++;
    // adjacency effects from the vacated board cell
    if (mv.from.z === 'b') {
      for (const [dc, dr] of ADJ.all) {
        const c = mv.from.c + dc, r = mv.from.r + dr;
        if (c < 0 || r < 0 || c >= S.cols || r >= S.rows) continue;
        const x = S.grid[c][r];
        if (!x || !x.g) continue;
        if (x.g.type === 'curtain') { x.g.n--; ev.push({ type: 'curtain', c, r, n: x.g.n }); if (x.g.n <= 0) delete x.g; }
      }
      for (const [dc, dr] of ADJ[S.rules.adjacency] || ADJ.all) {
        const c = mv.from.c + dc, r = mv.from.r + dr;
        if (c < 0 || r < 0 || c >= S.cols || r >= S.rows) continue;
        const x = S.grid[c][r];
        if (x && x.g && x.g.type === 'question') { delete x.g; ev.push({ type: 'reveal', c, r }); }
      }
    }
    // per-move effects
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) {
      const x = S.grid[c][r];
      if (x && x.g && x.g.type === 'ice') { x.g.n--; ev.push({ type: 'ice', c, r, n: x.g.n }); if (x.g.n <= 0) delete x.g; }
    }
    for (const p in S.sh) S.sh[p] = !S.sh[p];
    settle(S, ev);
    return { ok: true, to, events: ev };
  }

  function completeCats(S, ev) {
    let done = 0;
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) {
      const x = S.grid[c][r];
      if (x && x.t === 'cat' && x.n >= (S.caps[x.c] || 4)) {
        S.grid[c][r] = null; done++;
        ev.push({ type: 'clear', c, r, key: x.c });
        if (x.g && x.g.type === 'key') {
          for (let cc = 0; cc < S.cols; cc++) for (let rr = 0; rr < S.rows; rr++) {
            const y = S.grid[cc][rr];
            if (y && y.g && y.g.type === 'lock' && y.g.color === x.g.color) { delete y.g; ev.push({ type: 'unlock', c: cc, r: rr }); }
          }
        }
      }
    }
    if (done) for (let c = 0; c < S.cols; c++) if (S.dams[c] > 0) { S.dams[c] = Math.max(0, S.dams[c] - done); ev.push({ type: 'dam', c, n: S.dams[c] }); }
    return done;
  }

  function gravity(S, ev) {
    let changed = false;
    for (let c = 0; c < S.cols; c++) {
      let r = 0;
      while (r < S.rows) {
        if (isFixed(S, c, r)) { r++; continue; }
        let b = r; while (b + 1 < S.rows && !isFixed(S, c, b + 1)) b++;
        const items = [];
        for (let i = r; i <= b; i++) if (S.grid[c][i]) items.push(S.grid[c][i]);
        const empty = b - r + 1 - items.length;
        for (let i = r; i <= b; i++) {
          const nv = i - r < empty ? null : items[i - r - empty];
          if (S.grid[c][i] !== nv) changed = true;
          S.grid[c][i] = nv;
        }
        // refill the top segment from the reserve
        if (r === 0 && empty > 0 && S.dams[c] <= 0 && S.reserve[c].length) {
          const take = S.reserve[c].splice(0, empty);
          for (let k = 0; k < take.length; k++) S.grid[c][empty - 1 - k] = take[k];
          // compact again if reserve had fewer cards than holes
          if (take.length < empty) {
            const it = []; for (let i = r; i <= b; i++) if (S.grid[c][i]) it.push(S.grid[c][i]);
            for (let i = r; i <= b; i++) S.grid[c][i] = i - r < (b - r + 1 - it.length) ? null : it[i - r - (b - r + 1 - it.length)];
          }
          ev.push({ type: 'refill', c, n: take.length });
          changed = true;
        }
        r = b + 1;
      }
    }
    return changed;
  }

  function gather(S, ev) {
    if (!S.rules.autoGather) return false;
    let any = false;
    for (let i = 0; i < S.hold.length; i++) {
      const card = S.hold[i];
      if (!card || card === 'L') continue;
      for (let c = 0; c < S.cols && S.hold[i]; c++) for (let r = 0; r < S.rows; r++) {
        if (catAccepts(S, c, r, card)) { S.hold[i] = null; absorb(S, c, r, card, ev); ev.push({ type: 'gather', i, c, r }); any = true; break; }
      }
    }
    return any;
  }

  function settle(S, ev) {
    for (let guard = 0; guard < 200; guard++) {
      const a = completeCats(S, ev);
      const b = gravity(S, ev);
      const d = gather(S, ev);
      if (!a && !b && !d) break;
    }
  }

  function remaining(S) {
    let cats = 0, cards = 0;
    const scan = (x) => { if (!x || x === 'L') return; if (x.t === 'cat') cats++; else if (x.t === 'card') cards++; };
    S.grid.forEach((col) => col.forEach(scan)); S.reserve.forEach((col) => col.forEach(scan)); S.hold.forEach(scan);
    return { cats, cards };
  }
  function status(S) {
    if (remaining(S).cats === 0) return 'win';
    if (S.rules.moveLimit && S.moves <= 0) return 'no_moves';
    if (legalMoves(S).length === 0) return 'deadlock';
    return 'play';
  }

  // ---------- boosters
  function magnet(S, c, r) {
    const cat = S.grid[c][r];
    if (!cat || cat.t !== 'cat') return { ok: false };
    const need = (S.caps[cat.c] || 4) - cat.n;
    const ev = [];
    let got = 0;
    const takeIf = (x) => { const ok = x && x !== 'L' && x.t === 'card' && x.c === cat.c; if (ok && S.track) (cat.got || (cat.got = [])).push(x.v); return ok; };
    for (let i = 0; i < S.hold.length && got < need; i++) if (takeIf(S.hold[i])) { S.hold[i] = null; got++; }
    for (let cc = 0; cc < S.cols && got < need; cc++) for (let rr = 0; rr < S.rows && got < need; rr++) if (takeIf(S.grid[cc][rr])) { S.grid[cc][rr] = null; got++; ev.push({ type: 'magnet', c: cc, r: rr }); }
    for (let cc = 0; cc < S.cols && got < need; cc++) for (let k = S.reserve[cc].length - 1; k >= 0 && got < need; k--) if (takeIf(S.reserve[cc][k])) { S.reserve[cc].splice(k, 1); got++; }
    cat.n += got;
    if (cat.g && cat.g.type === 'rock') delete cat.g;
    settle(S, ev);
    return { ok: got > 0, got, events: ev };
  }
  function shuffleBoard(S, seed) {
    const cells = [];
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) {
      const x = S.grid[c][r];
      if (x && x.t === 'card' && !x.g && !isShutter(S, c, r)) cells.push([c, r]);
    }
    const cards = cells.map(([c, r]) => S.grid[c][r]);
    shuffle(cards, rng(seed || Date.now()));
    cells.forEach(([c, r], i) => { S.grid[c][r] = cards[i]; });
    return { ok: cells.length > 1 };
  }

  // ---------- solver
  function moveScore(S, mv) {
    const card = getSource(S, mv.from);
    let s = 0;
    if (mv.to.z === 'cat') {
      s += 1000;
      const cat = S.grid[mv.to.c][mv.to.r];
      if (cat.n + 1 >= (S.caps[cat.c] || 4)) s += 300;
      if (mv.from.z === 'h') s += 200;
      if (card.g && card.g.type === 'hammer') s += 150;
    } else {
      // parking: prefer cards whose category is still far away, free cells next to gimmicks
      if (mv.from.z === 'b') {
        for (const [dc, dr] of ADJ.all) {
          const c = mv.from.c + dc, r = mv.from.r + dr;
          if (c >= 0 && r >= 0 && c < S.cols && r < S.rows) { const x = S.grid[c][r]; if (x && x.g && (x.g.type === 'question' || x.g.type === 'curtain')) s += 60; if (x && x.t === 'cat') s += 15; }
        }
        s += mv.from.r * 3;
        // cards sitting on top of a category in the same column unblock nothing; cards with many siblings visible are good to park
      }
      if (mv.to.z === 'b') s += 20; // board park before using a holding slot
      if (mv.from.z === 'h') s -= 100;
    }
    return s;
  }

  function solve(S0, opts) {
    opts = opts || {};
    const budget = opts.nodes || 120000;
    const deadline = Date.now() + (opts.ms || 4000);
    const seen = new Map();
    let nodes = 0, aborted = false;
    const path = [];
    function dfs(S) {
      if (remaining(S).cats === 0) return true;
      if (S.rules.moveLimit && S.moves <= 0) return false;
      if (++nodes > budget || (nodes % 512 === 0 && Date.now() > deadline)) { aborted = true; return false; }
      const k = stateKey(S);
      const prev = seen.get(k);
      if (prev !== undefined && prev >= S.moves) return false;
      seen.set(k, S.moves);
      let mvs = legalMoves(S, { noHoldToBoard: true });
      mvs.forEach((m) => { m._s = moveScore(S, m); });
      mvs.sort((a, b) => b._s - a._s);
      const catMoves = mvs.filter((m) => m.to.z === 'cat');
      if (catMoves.length) mvs = catMoves.concat(mvs.filter((m) => m.to.z !== 'cat').slice(0, 6));
      else mvs = mvs.slice(0, 10);
      for (const m of mvs) {
        const S2 = cloneState(S);
        const res = applyMove(S2, m);
        if (!res.ok) continue;
        path.push(m);
        if (dfs(S2)) return true;
        path.pop();
        if (aborted) return false;
      }
      return false;
    }
    const ok = dfs(cloneState(S0));
    return { solvable: ok, moves: ok ? path.slice() : null, length: ok ? path.length : null, nodes, aborted: !ok && aborted };
  }

  // ---------- bot (difficulty estimate)
  function botPlay(S0, rand, mistake) {
    const S = cloneState(S0);
    let peakHold = 0;
    for (let step = 0; step < 2000; step++) {
      const st = status(S);
      if (st !== 'play') return { win: st === 'win', used: S.used, peakHold };
      const mvs = legalMoves(S, { noHoldToBoard: true });
      const cat = mvs.filter((m) => m.to.z === 'cat');
      let m;
      if (cat.length && rand() > mistake) m = cat[Math.floor(rand() * cat.length)];
      else {
        const park = mvs.filter((x) => x.to.z !== 'cat');
        const pool = park.length ? park : mvs;
        pool.forEach((x) => { x._s = moveScore(S, x) + rand() * 80; });
        pool.sort((a, b) => b._s - a._s);
        m = pool[Math.floor(rand() * Math.min(3, pool.length))];
      }
      applyMove(S, m);
      peakHold = Math.max(peakHold, S.hold.filter((x) => x && x !== 'L').length);
    }
    return { win: false, used: S.used, peakHold };
  }
  function estimateDifficulty(S0, runs, seed) {
    runs = runs || 40;
    const rand = rng(seed || 12345);
    let wins = 0, peak = 0;
    for (let i = 0; i < runs; i++) {
      const res = botPlay(S0, rand, 0.05 + 0.25 * (i % 4) / 3);
      if (res.win) wins++;
      peak += res.peakHold;
    }
    const winRate = wins / runs;
    const score = Math.round((1 - winRate) * 100);
    const tier = score < 35 ? 'Dễ' : score < 65 ? 'Thường' : score < 85 ? 'Khó' : 'Rất khó';
    return { winRate, score, tier, avgPeakHold: peak / runs, runs };
  }

  // ---------- validation
  function validate(level) {
    const issues = [];
    const count = {}, catCards = {};
    const scan = (x, where) => {
      if (!x || x.t === 'empty' || x.t === 'ad') return;
      if (x.t === 'card') count[x.c] = (count[x.c] || 0) + 1;
      if (x.t === 'cat') catCards[x.c] = (catCards[x.c] || 0) + 1;
    };
    (level.board || []).forEach((col) => (col || []).forEach((x) => scan(x)));
    (level.reserve || []).forEach((col) => (col || []).forEach((x) => scan(x)));
    ((level.holding && level.holding.start) || []).forEach((x) => scan(x));
    // a Category card that already holds n cards needs n fewer normal cards
    const pre = {};
    const scanPre = (x) => { if (x && x.t === 'cat' && x.n) pre[x.c] = (pre[x.c] || 0) + x.n; };
    (level.board || []).forEach((col) => (col || []).forEach(scanPre));
    (level.reserve || []).forEach((col) => (col || []).forEach(scanPre));
    for (const k in pre) count[k] = (count[k] || 0) + pre[k];
    const keys = new Set([...Object.keys(count), ...Object.keys(catCards)]);
    const caps = {}; (level.categories || []).forEach((c) => { caps[c.key] = c.cap; });
    for (const k of keys) {
      const cap = caps[k] || 4, n = count[k] || 0, cc = catCards[k] || 0;
      if (!cc) issues.push({ level: 'error', key: k, msg: `Có ${n} thẻ hình nhưng thiếu thẻ Category` });
      else if (cc * cap !== n) issues.push({ level: 'error', key: k, msg: `Thẻ hình ${n} ≠ sức chứa ${cc}×${cap}` });
    }
    const locks = new Set(), keysC = new Set();
    const scanG = (x) => { if (x && x.g) { if (x.g.type === 'lock') locks.add(x.g.color); if (x.g.type === 'key') keysC.add(x.g.color); } };
    (level.board || []).forEach((col) => (col || []).forEach(scanG));
    (level.reserve || []).forEach((col) => (col || []).forEach(scanG));
    for (const c of locks) if (!keysC.has(c)) issues.push({ level: 'error', key: c, msg: `Khóa màu ${c} không có Category mang chìa cùng màu` });
    const hasRock = [];
    (level.board || []).forEach((col) => (col || []).forEach((x) => { if (x && x.g && x.g.type === 'rock') hasRock.push(x.g.n); }));
    if (hasRock.length) {
      let hammers = 0;
      const scanH = (x) => { if (x && x.g && x.g.type === 'hammer') hammers++; };
      (level.board || []).forEach((col) => (col || []).forEach(scanH)); (level.reserve || []).forEach((col) => (col || []).forEach(scanH));
      const need = hasRock.reduce((a, b) => a + b, 0);
      if (hammers < need) issues.push({ level: 'error', key: 'rock', msg: `Cần ${need} thẻ búa để phá đá, đang có ${hammers}` });
    }
    return { issues, count, catCards };
  }

  // ---------- generator
  // gimmicks on board cards / board categories; key and rock go on the starting categories of the middle column
  function applyGimmicks(board, reserve, mid, rows, cols, g, rand) {
      const cardCells = [];
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (board[c][r] && board[c][r].t === 'card') cardCells.push([c, r]);
      shuffle(cardCells, rand);
      for (let k = 0; k < (g.question || 0) && cardCells.length; k++) { const [c, r] = cardCells.shift(); board[c][r].g = { type: 'question' }; }
      for (let k = 0; k < (g.ice || 0) && cardCells.length; k++) { const [c, r] = cardCells.shift(); board[c][r].g = { type: 'ice', n: 2 + Math.floor(rand() * 3) }; }
      for (let k = 0; k < (g.curtain || 0) && cardCells.length; k++) { const [c, r] = cardCells.shift(); board[c][r].g = { type: 'curtain', n: 1 + Math.floor(rand() * 3) }; }
      if (g.lock && cardCells.length) {
        // key goes on the first starting category; locks on random board cards of other categories
        const color = 'red';
        board[mid][rows - 1].g = { type: 'key', color };
        const keyCat = board[mid][rows - 1].c;
        let placed = 0;
        for (let i = 0; i < cardCells.length && placed < g.lock; i++) {
          const [c, r] = cardCells[i];
          if (board[c][r].c !== keyCat) { board[c][r].g = { type: 'lock', color }; cardCells.splice(i, 1); i--; placed++; }
        }
      }
      if (g.rock) {
        // encase one starting category; hammers ride on normal cards of other categories
        const n = g.rock;
        board[mid][rows - 2].g = { type: 'rock', n };
        const rockCat = board[mid][rows - 2].c;
        const pool2 = [];
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = board[c][r]; if (x && x.t === 'card' && !x.g && x.c !== rockCat) pool2.push(x); }
        reserve.forEach((col) => col.forEach((x) => { if (x.t === 'card' && x.c !== rockCat) pool2.push(x); }));
        shuffle(pool2, rand).slice(0, n + 1).forEach((x) => { x.g = { type: 'hammer' }; });
      }
      if (g.shutter && cardCells.length) { const [c, r] = cardCells.shift(); board[c][r].g = { type: 'shutter', open: false }; }
  }

  function generate(opts, library) {
    const o = Object.assign({ cols: 5, rows: 4, cats: 6, capMin: 4, capMax: 6, holdSlots: 5, holdLocked: 2, startCats: 3, slack: 0.25, seed: Date.now() & 0xffff, gimmicks: {}, tries: 40, name: 'Level' }, opts);
    for (let t = 0; t < o.tries; t++) {
      const rand = rng(o.seed + t * 7919);
      const pool = shuffle(library.slice(), rand).slice(0, o.cats);
      const categories = pool.map((c) => ({ key: c.key, name: c.name, cap: o.capMin + Math.floor(rand() * (o.capMax - o.capMin + 1)) }));
      const normals = [];
      categories.forEach((c, i) => {
        const lib = pool[i]; const nv = Math.max(1, lib.count || 10);
        const vars = shuffle([...Array(nv).keys()], rand);
        for (let k = 0; k < c.cap; k++) normals.push({ t: 'card', c: c.key, v: vars[k % nv] });
      });
      shuffle(normals, rand);
      const board = Array.from({ length: o.cols }, () => Array(o.rows).fill(null));
      const mid = Math.floor(o.cols / 2);
      const start = Math.min(o.startCats, categories.length, o.rows);
      for (let k = 0; k < start; k++) board[mid][o.rows - 1 - k] = { t: 'cat', c: categories[k].key };
      // fill the rest of the board with normals that belong to the starting categories first (so the opening has moves)
      const startKeys = new Set(categories.slice(0, start).map((c) => c.key));
      normals.sort((a, b) => (startKeys.has(b.c) ? 1 : 0) - (startKeys.has(a.c) ? 1 : 0) + (rand() - 0.5) * 1.2);
      for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) if (board[c][r] === null && !(c === mid && r === 0)) board[c][r] = normals.shift() || null;
      // remaining normals + remaining categories go to the reserves
      const rest = normals.slice();
      const laterCats = categories.slice(start).map((c) => ({ t: 'cat', c: c.key }));
      const reserve = Array.from({ length: o.cols }, () => []);
      rest.forEach((x, i) => reserve[i % o.cols].push(x));
      laterCats.forEach((x, i) => {
        const col = (mid + i + 1) % o.cols;
        const depth = Math.min(reserve[col].length, Math.floor(((i + 1) / (laterCats.length + 1)) * reserve[col].length * 0.8));
        reserve[col].splice(depth, 0, x);
      });
      applyGimmicks(board, reserve, mid, o.rows, o.cols, o.gimmicks || {}, rand);
      const level = {
        schema: 'catdrop-level/1', name: o.name, cols: o.cols, rows: o.rows, moves: 999, moveWarn: 10,
        holding: { slots: o.holdSlots, locked: o.holdLocked }, categories,
        board: board.map((col) => col.map((x) => x || { t: 'empty' })), reserve, dams: Array(o.cols).fill(0),
      };
      if ((o.gimmicks || {}).dam) level.dams[(mid + 2) % o.cols] = o.gimmicks.dam;
      if (validate(level).issues.length) continue;
      const S = createState(level);
      const sol = solve(S, { nodes: 60000, ms: 2500 });
      if (!sol.solvable) continue;
      level.moves = Math.ceil(sol.length * (1 + o.slack)) + 2;
      level.meta = { generatedSeed: o.seed + t * 7919, solutionLength: sol.length };
      return level;
    }
    return null;
  }

  // ---------- generate from a stage profile (fixed category count, capacities and move budget)
  // p: {stage, caps:[...], moves, boardMix, gimmicks}; cfg: {cols, rows, startCats, holding:{slots,locked}, moveWarn}
  function generateProfile(p, cfg, library, opts) {
    opts = opts || {};
    const cols = cfg.cols || 5, rows = cfg.rows || 4, mid = Math.floor(cols / 2);
    const start = Math.min(cfg.startCats || 3, rows - 1, p.caps.length);
    const tries = opts.tries || 30, seed = opts.seed || 1;
    const avoid = opts.avoid || new Set();
    // tuning per stage kind: how late a category card shows up after its first cards, how scattered the cards are,
    // and what share of the solution should be "parking" moves (target = cards + (moves - cards) × park)
    const KIND = { breather: { delay: 0.2, noise: 1.6, mix: 0.6, park: 0.25 }, normal: { delay: 0.7, noise: 2.6, mix: 0.4, park: 0.45 }, hard: { delay: 1.1, noise: 3.2, mix: 0.3, park: 0.65 } };
    const K0 = Object.assign({}, KIND[p.kind] || KIND.normal, p.tune || {});
    // h nudges the layout harder/easier after each rated candidate that falls outside the band
    let h = 0, K = K0;
    const tuneK = () => ({ delay: Math.max(0, K0.delay + 0.35 * h), noise: Math.max(0.5, K0.noise + 0.5 * h), mix: Math.min(0.85, Math.max(0.1, K0.mix - 0.08 * h)), park: K0.park });
    const nCards = p.caps.reduce((a, b) => a + b, 0);
    const target = nCards + Math.max(0, p.moves - nCards) * K.park;
    const want = opts.candidates || 6;
    // target difficulty band per kind (difficulty v3 score); opts.band overrides, opts.band === false disables
    const BANDS = { breather: [12, 42], normal: [35, 62], hard: [52, 80] };
    const band = opts.band === false ? null : (opts.band || BANDS[p.kind] || BANDS.normal);
    let best = null; const good = [];
    for (let t = 0; t < tries && good.length < want; t++) {
      const rand = rng(seed + t * 7919 + p.stage * 104729);
      K = tuneK();
      // pick distinct categories, preferring ones with enough images for distinct variants and not used by recent stages
      const lib = shuffle(library.slice(), rand);
      lib.sort((a, b) => (avoid.has(a.key) ? 1 : 0) - (avoid.has(b.key) ? 1 : 0));
      const caps = shuffle(p.caps.slice(), rand);
      const used = new Set(); const categories = [];
      for (const cap of caps) {
        let pick = lib.find((a) => !used.has(a.key) && (a.count || 0) >= cap) || lib.find((a) => !used.has(a.key));
        if (!pick) break;
        used.add(pick.key); categories.push({ key: pick.key, name: pick.name, cap, n: pick.count || cap });
      }
      if (categories.length < caps.length) return { level: null, error: `Cần ít nhất ${caps.length} category art, đang có ${library.length}` };
      const cards = {};
      categories.forEach((c) => { const vars = shuffle([...Array(Math.max(1, c.n)).keys()], rand); cards[c.key] = Array.from({ length: c.cap }, (_, k) => ({ t: 'card', c: c.key, v: vars[k % vars.length] })); });
      // the first `start` categories open on the board; the rest appear from the face-down stacks in this order
      const open = categories.slice(0, start), later = categories.slice(start);
      const board = Array.from({ length: cols }, () => Array(rows).fill(null));
      open.forEach((c, k) => { board[mid][rows - 1 - k] = { t: 'cat', c: c.key }; });
      const freeCells = [];
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (!board[c][r] && !(c === mid && r === 0)) freeCells.push([c, r]);
      // board cards: a share from the open categories (boardMix), the rest from categories that appear later
      const openPool = shuffle(open.flatMap((c) => cards[c.key]), rand);
      const laterPool = shuffle(later.slice(0, Math.max(2, Math.ceil(later.length / 2))).flatMap((c) => cards[c.key]), rand);
      const nOpen = Math.min(openPool.length, Math.round(freeCells.length * (p.boardMix == null ? K.mix : p.boardMix)));
      const onBoard = openPool.slice(0, nOpen).concat(laterPool.slice(0, freeCells.length - nOpen));
      while (onBoard.length < freeCells.length && openPool.length > onBoard.filter((x) => open.some((c) => c.key === x.c)).length) {
        const x = openPool.find((y) => !onBoard.includes(y)); if (!x) break; onBoard.push(x);
      }
      shuffle(onBoard, rand);
      freeCells.forEach(([c, r], i) => { board[c][r] = onBoard[i] || null; });
      const placed = new Set(onBoard);
      // face-down stacks: remaining cards sorted by the time their category appears (+ noise); category cards slightly ahead of their own cards
      const appear = {}; open.forEach((c) => { appear[c.key] = 0; }); later.forEach((c, i) => { appear[c.key] = 1 + i; });
      const seq = [];
      categories.forEach((c) => cards[c.key].forEach((x) => { if (!placed.has(x)) seq.push({ x, t: appear[c.key] + (rand() - 0.5) * K.noise }); }));
      later.forEach((c) => seq.push({ x: { t: 'cat', c: c.key }, t: appear[c.key] + K.delay * (0.5 + rand()) }));
      seq.sort((a, b) => a.t - b.t);
      const reserve = Array.from({ length: cols }, () => []);
      seq.forEach(({ x }) => {
        // deal to one of the shortest columns
        const min = Math.min(...reserve.map((r) => r.length));
        const cand = reserve.map((r, i) => i).filter((i) => reserve[i].length <= min + 1);
        reserve[cand[Math.floor(rand() * cand.length)]].push(x);
      });
      applyGimmicks(board, reserve, mid, rows, cols, p.gimmicks || {}, rand);
      const level = {
        schema: 'catdrop-level/1', name: `Màn ${p.stage}`, cols, rows, moves: p.moves, moveWarn: cfg.moveWarn || 10,
        holding: { slots: (cfg.holding && cfg.holding.slots) || 5, locked: (cfg.holding && cfg.holding.locked) || 0 },
        categories: categories.map(({ key, name, cap }) => ({ key, name, cap })),
        board: board.map((col) => col.map((x) => x || { t: 'empty' })), reserve, dams: Array(cols).fill(0),
      };
      if ((p.gimmicks || {}).dam) level.dams[(mid + 2) % cols] = p.gimmicks.dam;
      if (validate(level).issues.length) continue;
      const sol = solve(createState(level), { nodes: opts.nodes || 80000, ms: opts.ms || 2500 });
      if (!sol.solvable) continue;
      level.meta = { profileStage: p.stage, profileSource: p.source, seed: seed + t * 7919 + p.stage * 104729, solutionLength: sol.length, slack: p.moves - sol.length };
      level.meta.targetSolution = Math.round(target);
      if (sol.length <= p.moves) {
        if (band) {
          // quick difficulty estimate (fewer bot runs); stop early once a candidate sits near the middle of the band
          const d = difficulty(createState(level), { runsPerProfile: opts.rateRuns || 4, nodes: 15000, ms: 500, seed: 99 });
          level.meta.estScore = d.score;
          if (d.score < band[0]) h = Math.min(4, h + 1); else if (d.score > band[1]) h = Math.max(-3, h - 1);
          const dist = d.score < band[0] ? band[0] - d.score : d.score > band[1] ? d.score - band[1] : 0;
          level._fit = dist * 100 + Math.abs(d.score - (band[0] + band[1]) / 2);
          good.push(level);
          if (dist === 0 && Math.abs(d.score - (band[0] + band[1]) / 2) <= (band[1] - band[0]) / 4) break;
        } else good.push(level);
        continue;
      }
      if (!best || sol.length < best.meta.solutionLength) best = level;
    }
    if (good.length) {
      if (band) good.sort((a, b) => a._fit - b._fit);
      else good.sort((a, b) => Math.abs(a.meta.solutionLength - target) - Math.abs(b.meta.solutionLength - target));
      good.forEach((l) => { delete l._fit; });
      return { level: good[0], tries: good.length };
    }
    if (best) { best.moves = best.meta.solutionLength + 3; best.meta.movesRaised = true; return { level: best, tries, raised: true }; }
    return { level: null, error: 'Không tìm được bố cục có đường thắng sau ' + tries + ' lần thử' };
  }

  // ---------- difficulty v3 (mirrors the RoomSort tool's scale: lose rate 40, early loss 15, min holding 30, peak holding 15)
  const PROFILES = [
    { name: 'Bấm bừa', mistake: 0.45 }, { name: 'Mới chơi', mistake: 0.3 }, { name: 'Hay nhầm', mistake: 0.2 },
    { name: 'Trung bình', mistake: 0.12 }, { name: 'Khá', mistake: 0.06 }, { name: 'Giỏi', mistake: 0.02 }, { name: 'Tính trước', mistake: 0, plan: true },
  ];
  const TIERS = [{ min: 88, name: 'Rất khó', file: 'Super Hard' }, { min: 80, name: 'Khó', file: 'Hard' }, { min: 45, name: 'Thường', file: '' }, { min: -1, name: 'Dễ', file: '' }];
  const tierOf = (score) => TIERS.find((t) => score >= t.min);
  function withSlots(S0, k) {
    const S = cloneState(S0);
    let open = 0; S.hold = S.hold.map((x) => { if (x !== 'L' && open < k) { open++; return x; } return x === null || x === 'L' ? 'L' : x; });
    return S;
  }
  function minHolding(S0, opts) {
    const open = S0.hold.filter((x) => x !== 'L').length;
    for (let k = 0; k <= open; k++) {
      const sol = solve(withSlots(S0, k), { nodes: (opts && opts.nodes) || 30000, ms: (opts && opts.ms) || 900 });
      if (sol.solvable) return { k, sol };
    }
    return { k: null, sol: null };
  }
  function difficulty(S0, opts) {
    opts = opts || {};
    const runs = opts.runsPerProfile || 8;
    const rand = rng(opts.seed || 4242);
    const open = Math.max(1, S0.hold.filter((x) => x !== 'L').length);
    const total = remaining(S0).cards || 1;
    let losses = 0, early = 0, peakSum = 0, wins = 0, peakWinSum = 0, n = 0;
    const perProfile = [];
    for (const p of PROFILES) {
      let pw = 0;
      for (let i = 0; i < runs; i++) {
        const S = cloneState(S0);
        let peak = 0;
        for (let step = 0; step < 3000; step++) {
          const stt = status(S); if (stt !== 'play') break;
          const mvs = legalMoves(S, { noHoldToBoard: true });
          const cat = mvs.filter((m) => m.to.z === 'cat');
          let m;
          if (cat.length && rand() >= p.mistake) {
            cat.forEach((x) => { x._s = moveScore(S, x) + rand() * 40; }); cat.sort((a, b) => b._s - a._s); m = cat[0];
          } else {
            const park = mvs.filter((x) => x.to.z !== 'cat'); const pool = park.length ? park : mvs;
            if (rand() < p.mistake) m = pool[Math.floor(rand() * pool.length)];
            else { pool.forEach((x) => { x._s = moveScore(S, x) + rand() * (p.plan ? 10 : 80); }); pool.sort((a, b) => b._s - a._s); m = pool[0]; }
          }
          applyMove(S, m);
          peak = Math.max(peak, S.hold.filter((x) => x && x !== 'L').length);
        }
        const win = status(S) === 'win';
        n++; peakSum += peak;
        if (win) { wins++; pw++; peakWinSum += peak; } else { losses++; early += remaining(S).cards / total; }
      }
      perProfile.push({ name: p.name, winRate: pw / runs });
    }
    const mh = opts.skipMinHold ? { k: null } : minHolding(S0, opts);
    const loseRate = losses / n;
    const minHoldPart = mh.k == null ? 1 : mh.k / open;
    const score = Math.round((40 * loseRate + 15 * (losses ? early / losses : 0) + 30 * minHoldPart + 15 * (peakSum / n) / open) * 10) / 10;
    const t = tierOf(score);
    return { score, tier: t.name, fileSuffix: t.file, winRate: wins / n, loseRate, minHold: mh.k, openSlots: open, avgPeak: peakSum / n, avgPeakWin: wins ? peakWinSum / wins : null, perProfile, runs: n };
  }

  // ---------- state -> level (edit in the middle of a playtest)
  function stateToLevel(S, base) {
    const cell = (x) => { if (x == null) return { t: 'empty' }; const o = cloneCell(x); delete o.got; return o; };
    const board = S.grid.map((col, c) => col.map((x, r) => {
      const o = cell(x);
      if (S.sh[c + ',' + r] !== undefined) o.g = { type: 'shutter', open: !!S.sh[c + ',' + r] };
      return o;
    }));
    const lv = JSON.parse(JSON.stringify(base));
    lv.board = board; lv.reserve = S.reserve.map((col) => col.map(cell)); lv.dams = S.dams.slice();
    lv.moves = S.moves;
    lv.holding = { slots: S.hold.length, locked: S.hold.filter((x) => x === 'L').length, start: S.hold.filter((x) => x && x !== 'L').map(cell) };
    return lv;
  }

  // ---------- variants ("biến tấu")
  const STRENGTH = { light: 0.2, medium: 0.35, strong: 0.5 };
  function makeVariant(level, opts) {
    const o = Object.assign({ mode: 'board', strength: 'medium', seed: 1 }, opts);
    const rand = rng(o.seed);
    const lv = JSON.parse(JSON.stringify(level));
    // slots = positions whose card identity (category + variant) may move; gimmicks stay with the position
    let swaps = 0;
    if (o.mode === 'reserve' || o.mode === 'all') {
      // reorder each reserve column (and for 'all' also move cards between columns keeping column lengths)
      const frac = STRENGTH[o.strength] || 0.35;
      lv.reserve.forEach((col) => {
        const k = Math.max(1, Math.round(col.length * frac));
        for (let t = 0; t < k && col.length > 1; t++) { const i = Math.floor(rand() * col.length), j = Math.floor(rand() * col.length); if (i !== j) { [col[i], col[j]] = [col[j], col[i]]; swaps++; } }
      });
    }
    const slots = [];
    lv.board.forEach((col, c) => col.forEach((x, r) => { if (x && x.t === 'card') slots.push({ z: 'b', c, r }); }));
    if (o.mode === 'all') lv.reserve.forEach((col, c) => col.forEach((x, i) => { if (x && x.t === 'card') slots.push({ z: 'r', c, i }); }));
    const get = (s) => (s.z === 'b' ? lv.board[s.c][s.r] : lv.reserve[s.c][s.i]);
    if (o.mode !== 'reserve' && slots.length > 1) {
      const want = Math.max(1, Math.round(slots.length * (STRENGTH[o.strength] || 0.35) / 2));
      for (let t = 0; t < want * 4 && swaps < want + (o.mode === 'all' ? want : 0); t++) {
        const a = slots[Math.floor(rand() * slots.length)], b = slots[Math.floor(rand() * slots.length)];
        if (a === b) continue;
        const xa = get(a), xb = get(b);
        if (xa.c === xb.c) continue;
        const ca = xa.c, va = xa.v; xa.c = xb.c; xa.v = xb.v; xb.c = ca; xb.v = va; swaps++;
      }
    }
    lv.meta = Object.assign({}, lv.meta, { variantOf: level.key, variantSeed: o.seed, variantMode: o.mode, variantStrength: o.strength, swaps });
    return lv;
  }

  function unlockHold(S, i) { if (S.hold[i] !== 'L') return false; S.hold[i] = null; settle(S, []); return true; }
  function openAd(S, c, r) { const x = S.grid[c][r]; if (!x || x.t !== 'ad') return false; S.grid[c][r] = null; settle(S, []); return true; }

  const API = { botPlay, generateProfile, difficulty, minHolding, stateToLevel, makeVariant, tierOf, TIERS, PROFILES, unlockHold, openAd, settle, createState, cloneState, legalMoves, applyMove, status, remaining, magnet, shuffleBoard, solve, estimateDifficulty, validate, generate, landingCell, catAccepts, getSource, isShutter, shutClosed, stateKey, rng, DEFAULT_RULES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.CD = API;
})(typeof window !== 'undefined' ? window : globalThis);
