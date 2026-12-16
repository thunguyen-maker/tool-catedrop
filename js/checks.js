/* ================= stats / solver UI ================= */
function renderStats(){
  const L=cur(),cnt=counts(L),box=$('#stats');let h='<table class="st">';
  L.topics.forEach(t=>{const n=cnt[t.id]||0,cls=n===t.required?'ok':n<t.required?'bad':'warn';
    h+=`<tr class="${cls}"><td><i class="dotc" style="background:${catColor(t.id)}"></i> ${esc(t.name)}</td><td>${n} / ${t.required}</td><td>${n===t.required?'✓':n<t.required?'thiếu '+(t.required-n):'dư '+(n-t.required)}</td></tr>`;});
  h+='</table>';
  const known=new Set(L.topics.map(t=>t.id)),stray=L.cols.flat().filter(k=>!known.has(k.topic)).length;
  const total=L.cols.flat().length,sum=L.topics.reduce((a,t)=>a+t.required,0);
  h+=`<div class="muted" style="margin-top:6px">Thẻ trên bàn: <b>${total}</b> / sức chứa ${capacity(L)} · Σ yêu cầu: <b>${sum}</b></div>`;
  h+=`<div class="msg ${L.moves<total?'bad':'ok'}" style="background:#f0f6ff;color:#1c2a45">Lượt tối thiểu lý tưởng = số thẻ = <b>${total}</b> (mỗi thẻ 1 lượt).
    Moves hiện tại: <b>${L.moves}</b>${L.moves<total?' ⚠ ít hơn số thẻ → không thể thắng':` (dư ${L.moves-total})`}
    <div class="row" style="margin-top:5px"><button id="btnMovesCards" class="sm">Đặt moves = ${total} (số thẻ)</button></div></div>`;
  const seen={},dup=new Set();L.cols.flat().forEach(k=>{if(seen[k.icon])dup.add(k.icon);seen[k.icon]=1;});
  if(dup.size)h+=`<div class="msg bad">Icon bị trùng: ${[...dup].map(esc).join(' ')} – mỗi icon chỉ được dùng 1 thẻ.</div>`;
  const mys=L.cols.flat().filter(k=>k.element==='mystery').length;
  if(mys)h+=`<div class="muted">❓ Thẻ bí ẩn: <b>${mys}</b> (chỉ lật khi kéo đúng 1 thẻ kề sát vào chủ đề)</div>`;
  if(stray)h+=`<div class="msg warn">${stray} thẻ thuộc chủ đề không có trong danh sách yêu cầu → không bao giờ xếp được.</div>`;
  box.innerHTML=h;
  $('#btnMovesCards').onclick=()=>{L.moves=Math.max(1,total);save();renderSettings();renderStats();renderSolve();renderJSON();toast('Đã đặt moves = '+L.moves);};
}
function renderSolve(){
  const L=cur(),b=$('#solveBox');let h='<div class="row" style="margin-top:8px"><button id="btnSolve" class="sm pri">▶ Kiểm tra giải được</button>';
  if(lastSolve&&lastSolve.status==='solved')h+=`<button id="btnSetMoves" class="sm">Đặt moves = ${lastSolve.minMoves} + dư</button>`;
  h+='</div>';
  const s=lastSolve;
  if(s){
    if(s.status==='solved'){h+=`<div class="msg ok">✓ Giải được. Tối thiểu ${s.exact?'':'≈ '}<b>${s.minMoves}</b> lượt (dùng ô chờ ${s.slotMoves} lần).</div>`;
      if(L.moves<s.minMoves)h+=`<div class="msg bad">Moves hiện tại (${L.moves}) &lt; tối thiểu (${s.minMoves}) → không thể thắng.</div>`;
      else h+=`<div class="msg ok" style="background:#f0f6ff;color:#1c2a45">Moves hiện tại ${L.moves} (dư ${L.moves-s.minMoves} so với đường đi tối ưu).</div>`;}
    else if(s.status==='unsolvable')h+='<div class="msg bad">✗ Không có cách giải với bố cục này.</div>';
    else if(s.status==='invalid')h+='<div class="msg bad">Thiếu thẻ cho một số chủ đề – chưa thể giải.</div>';
    else h+='<div class="msg warn">Bàn quá phức tạp, solver dừng lại (chưa kết luận được).</div>';
  }
  b.innerHTML=h;
  $('#btnSolve').onclick=()=>{b.insertAdjacentHTML('beforeend','<div class="msg warn">Đang tính…</div>');setTimeout(()=>{lastSolve=solve(cur(),400000);renderSolve();},20);};
  const sm=$('#btnSetMoves');if(sm)sm.onclick=()=>{L.moves=lastSolve.minMoves+(+$('#genSlack').value||0);renderSettings();save();renderSolve();renderJSON();toast('Đã đặt moves = '+L.moves);};
}
function renderJSON(){const ta=$('#json');if(document.activeElement===ta)return;ta.value=JSON.stringify(exportLevel(cur(),store.cur),null,2);}
