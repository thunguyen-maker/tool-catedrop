/* ================= stats / solver UI ================= */
function renderStats(level=typeof canvasPreviewLevel==='function'?canvasPreviewLevel():cur()){
  const L=level||cur(),cnt=counts(L),box=$('#stats');let h='<table class="st stats-topics">';
  L.topics.forEach(t=>{const n=cnt[t.id]||0,cls=n===t.required?'ok':n<t.required?'bad':'warn';
    h+=`<tr class="${cls} stats-topic-row" data-topic="${esc(t.id)}" tabindex="0" role="button" title="Bấm để xem vật phẩm trong nhóm"><td><i class="dotc" style="background:${catColor(t.id)}"></i> ${esc(t.name)}</td><td>${n} / ${t.required}</td><td>${n===t.required?'✓':n<t.required?'thiếu '+(t.required-n):'dư '+(n-t.required)}</td></tr>`;});
  h+='</table><div id="statsItems" class="stats-items" hidden></div>';
  const known=new Set(L.topics.map(t=>t.id)),stray=L.cols.flat().filter(k=>!known.has(k.topic)).length;
  const total=L.cols.flat().length,sum=L.topics.reduce((a,t)=>a+t.required,0);
  h+=`<div class="muted" style="margin-top:6px">Thẻ trên bàn: <b>${total}</b> / sức chứa ${capacity(L)} · Σ yêu cầu: <b>${sum}</b></div>`;
  h+=`<div class="msg ${L.moves<total?'bad':'ok'}" style="background:#f0f6ff;color:#1c2a45">Lượt tối thiểu lý tưởng = số thẻ = <b>${total}</b> (mỗi thẻ 1 lượt).
    Moves hiện tại: <b>${L.moves}</b>${L.moves<total?' ⚠ ít hơn số thẻ → không thể thắng':` (dư ${L.moves-total})`}
    ${L===cur()?`<div class="row" style="margin-top:5px"><button id="btnMovesCards" class="sm">Đặt moves = ${total} (số thẻ)</button></div>`:``}</div>`;
  const seen={},dup=new Set();L.cols.flat().forEach(k=>{if(seen[k.icon])dup.add(k.icon);seen[k.icon]=1;});
  if(dup.size)h+=`<div class="msg bad">Icon bị trùng: ${[...dup].map(esc).join(' ')} – mỗi icon chỉ được dùng 1 thẻ.</div>`;
  const mys=L.cols.flat().filter(k=>k.element==='mystery').length;
  if(mys)h+=`<div class="muted">❓ Thẻ bí ẩn: <b>${mys}</b> (chỉ lật khi kéo đúng 1 thẻ kề sát vào chủ đề)</div>`;
  const ices=L.cols.flat().filter(k=>k.element==='ice');
  if(ices.length)h+=`<div class="muted">🧊 Thẻ băng: <b>${ices.length}</b> (số đếm ${[...new Set(ices.map(iceLeft))].sort((a,b)=>a-b).join(', ')} – giảm 1 mỗi lượt di chuyển)</div>`;
  const locks=L.cols.flat().filter(k=>k.element==='lock'),lc=new Map();locks.forEach(k=>lc.set(lockIdx(k.color),(lc.get(lockIdx(k.color))||0)+1));
  const keys=new Map();L.topics.forEach(t=>{if(hasKey(t))keys.set(lockIdx(t.key),t.name);});
  if(locks.length||keys.size){
    h+=`<div class="muted">🔒 Khóa: ${[...lc].map(([c,n])=>`<i class="dotc" style="background:${lockHex(c)}"></i>${n} ${lockName(c)}`).join(' · ')||'0'}`+
       ` · 🔑 Chìa: ${[...keys].map(([c,nm])=>`<i class="dotc" style="background:${lockHex(c)}"></i>${esc(nm)}`).join(' · ')||'0'}</div>`;
    const noKey=[...lc.keys()].filter(c=>!keys.has(c)),noLock=[...keys.keys()].filter(c=>!lc.has(c));
    if(noKey.length)h+=`<div class="msg warn">Ổ khóa ${noKey.map(lockName).join(', ')} không có chủ đề nào mang chìa cùng màu → level sẽ bị khóa/không giải được nếu không bổ sung chìa.</div>`;
    if(noLock.length)h+=`<div class="msg warn">Chìa ${noLock.map(lockName).join(', ')} không mở ổ khóa nào.</div>`;
    // Thẻ bị khóa thuộc chính chủ đề mang chìa cùng màu -> không thể hoàn thành chủ đề đó
    L.topics.forEach(t=>{if(!hasKey(t))return;const self=locks.filter(k=>k.topic===t.id&&lockIdx(k.color)===lockIdx(t.key)).length;
      if(self&&(cnt[t.id]||0)-self<t.required)h+=`<div class="msg bad">${self} thẻ "${esc(t.name)}" bị khóa bằng chính màu chìa của chủ đề "${esc(t.name)}" → chủ đề này không thể hoàn thành.</div>`;});
  }
  if(stray)h+=`<div class="msg warn">${stray} thẻ thuộc chủ đề không có trong danh sách yêu cầu → không bao giờ xếp được.</div>`;
  box.innerHTML=h;
  const detail=$('#statsItems');
  const showTopicItems=id=>{
    const topic=L.topics.find(t=>String(t.id)===String(id));
    if(!topic||!detail)return;
    const items=L.cols.flat().filter(k=>String(k.topic)===String(id));
    detail.hidden=false;
    detail.innerHTML=`<div class="stats-items-head"><b>${esc(topic.name)}</b><span>${items.length} vật phẩm</span><button type="button" class="stats-items-close" title="Đóng">×</button></div>`+
      (items.length?`<div class="stats-item-grid">${items.map((k,i)=>`<div class="stats-item" title="${esc(topic.name)} · thẻ ${i+1}"><span class="stats-item-art">${iconHtml(k.icon,k.art)}</span><span class="stats-item-name">${esc(String(k.icon||'').split('/').pop()||'Thẻ '+(i+1))}</span>${k.element?`<small>${esc(elementOf(k)?.name||k.element)}</small>`:''}</div>`).join('')}</div>`:'<div class="muted">Chưa có vật phẩm của nhóm này trên bàn.</div>');
    box.querySelectorAll('.stats-topic-row').forEach(row=>row.classList.toggle('active',String(row.dataset.topic)===String(id)));
    detail.querySelector('.stats-items-close').onclick=()=>{detail.hidden=true;box.querySelectorAll('.stats-topic-row').forEach(row=>row.classList.remove('active'));};
  };
  box.querySelectorAll('.stats-topic-row').forEach(row=>{
    row.addEventListener('click',()=>showTopicItems(row.dataset.topic));
    row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showTopicItems(row.dataset.topic);}});
  });
  const moveBtn=$('#btnMovesCards');
  if(moveBtn)moveBtn.onclick=()=>{L.moves=Math.max(1,total);markDirty(L);save();renderSettings();renderStats();renderSolve();renderJSON();toast('Đã đặt moves = '+L.moves);};
}
function renderSolve(){
  const L=typeof canvasPreviewLevel==='function'?canvasPreviewLevel():cur(),b=$('#solveBox');
  if(typeof transformState!=='undefined'&&transformState.canvasPreview){b.innerHTML='<div class="muted">Đang xem '+(transformState.canvasPreview==='draft'?'bản nháp':'bản gốc')+' – kiểm tra đã đổi theo bản đang hiển thị.</div>';return;}
  let h='<div class="row" style="margin-top:8px"><button id="btnSolve" class="sm pri">▶ Check solvable kỹ</button>';
  if(lastSolve&&lastSolve.status==='solved')h+=`<button id="btnSetMoves" class="sm">Đặt moves = ${lastSolve.minMoves} + dư</button>`;
  h+='</div>';
  const s=lastSolve;
  if(s){
    if(s.status==='solved'){h+=`<div class="msg ok">✓ ${s.approximateEngine?'Có đường giải tham chiếu. ':'Giải được. '}Tối thiểu ${s.approximateEngine?'≈ ':s.exact?'':'≈ '}<b>${s.minMoves}</b> lượt (dùng ô chờ ${s.slotMoves||0} lần).</div>`;
      if(L.moves<s.minMoves)h+=`<div class="msg bad">Moves hiện tại (${L.moves}) &lt; tối thiểu (${s.minMoves}) → không thể thắng.</div>`;
      else h+=`<div class="msg ok" style="background:#f0f6ff;color:#1c2a45">Moves hiện tại ${L.moves} (dư ${L.moves-s.minMoves} so với đường đi tối ưu).</div>`;}
    else if(s.status==='unsolvable')h+='<div class="msg bad">✗ Không có cách giải với bố cục này.</div>';
    else if(s.status==='invalid')h+='<div class="msg bad">Thiếu thẻ cho một số chủ đề – chưa thể giải.</div>';
    else if(s.status==='estimated')h+='<div class="msg warn">Đã chấm điểm tham khảo; chưa kết luận chắc chắn đường giải trong giới hạn tìm kiếm.</div>';
    else h+='<div class="msg warn">Bàn quá phức tạp, solver dừng lại (chưa kết luận được).</div>';
  }
  b.innerHTML=h;
  $('#btnSolve').onclick=()=>{b.insertAdjacentHTML('beforeend','<div class="msg warn">Đang tính…</div>');setTimeout(()=>{lastSolve=solve(cur(),2000000);renderSolve();},20);};
  const sm=$('#btnSetMoves');if(sm)sm.onclick=()=>{L.moves=lastSolve.minMoves+(+$('#genSlack').value||0);markDirty(L);renderSettings();save();renderSolve();renderJSON();toast('Đã đặt moves = '+L.moves);};
}
function renderJSON(){const ta=$('#json');if(document.activeElement===ta)return;ta.value=JSON.stringify(exportLevel(cur(),store.cur),null,2);}
