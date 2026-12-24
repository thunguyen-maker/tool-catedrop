let solutionVisible=false;
function solutionCardHtml(card){return card?`<span class="solution-art">${iconHtml(card.icon,card.art)}</span>`:'<span class="solution-art empty">—</span>';}
function solutionTopicHtml(L,topic){if(!topic)return '<span class="solution-dest">?</span>';const rep=topicRepresentative(L,topic);return `<span class="solution-dest-art">${iconHtml(rep.icon,rep.art)}</span><span class="solution-dest-name">${esc(topic.name)}</span>`;}
function solutionColName(c){return `cột ${Number(c)+1} (từ trái sang)`;}
function solutionSourceLabel(src){if(src&&src.z==='b')return ` từ ${solutionColName(src.c)}`;if(src&&src.z==='h')return ` từ ô chờ ${Number(src.i)+1}`;return '';}
function solutionPathRows(L,path){
  const cols=clone(L.cols),slots=[];let rows=[];
  const visible=(c,j)=>{const col=cols[c]||[];return col[j]||null;};
  path.forEach((a,idx)=>{
    let card=null,label='';let target='';
    if(a.type==='board-topic'){
      card=visible(a.c,a.j);const t=L.topics[a.topic];target=solutionTopicHtml(L,t);label=`Đưa thẻ từ ${solutionColName(a.c)} vào nhóm ${t?t.name:'?'}`;if(card)cols[a.c].splice(a.j,1);
    }else if(a.type==='slot-topic'){
      card=slots[a.slot]||null;const t=L.topics[a.topic];target=solutionTopicHtml(L,t);label=`Đưa thẻ chờ vào nhóm ${t?t.name:'?'}`;if(a.slot>=0)slots.splice(a.slot,1);
    }else if(a.type==='board-empty'){
      card=visible(a.c,a.j);target=`<span class="solution-column">${esc(solutionColName(a.toC))}</span>`;label=`Chuyển thẻ từ ${solutionColName(a.c)} sang ${solutionColName(a.toC)} (ô trống)`;if(card){cols[a.c].splice(a.j,1);cols[a.toC].push(card);}
    }else if(a.type==='board-slot'){
      card=visible(a.c,a.j);target=`<span class="solution-slot">Ô chờ</span>`;label=`Đưa thẻ từ ${solutionColName(a.c)} vào ô chờ`;if(card){cols[a.c].splice(a.j,1);slots.push(card);}
    }else if(a.type==='swap'){
      const col=cols[a.c]||[],hidden=Math.max(0,col.length-visOf(a.c)),top=hidden-1;card=visible(a.c,a.j);target=`<span class="solution-column">Stack ${solutionColName(a.c)}</span>`;label=`Swap thẻ ở ${solutionColName(a.c)} với stack cùng cột`;if(hidden>0&&a.j>=hidden)[col[top],col[a.j]]=[col[a.j],col[top]];
    }else if(a.from&&a.to){
      card=a.from.z==='b'?visible(a.from.c,a.from.r):slots[a.from.i];
      if(a.to.z==='cat'){const t=L.topics.find(x=>String(x.id)===String(a.to.c));target=solutionTopicHtml(L,t);label=`Đưa thẻ${solutionSourceLabel(a.from)} vào nhóm ${t?t.name:'?'}`;}
      else if(a.to.z==='h'){target='<span class="solution-slot">Ô chờ</span>';label=`Đưa thẻ${solutionSourceLabel(a.from)} vào ô chờ`;}
      else{target=`<span class="solution-column">${esc(solutionColName(a.to.c))}</span>`;label=`Chuyển thẻ${solutionSourceLabel(a.from)} sang ${solutionColName(a.to.c)}`;}
    }else return;
    rows.push(`<div class="solution-step"><b class="solution-num">${idx+1}</b>${solutionCardHtml(card)}<span class="solution-arrow">→</span><span class="solution-target">${target}</span><span class="solution-label">${esc(label)}</span></div>`);
  });
  return rows.join('');
}
function renderSolutionPanel(){
  const panel=$('#solutionPanel'),steps=$('#solutionSteps'),summary=$('#solutionSummary'),actions=$('#solutionActions');if(!panel||!steps)return;
  const s=lastSolve,L=cur(),path=s&&Array.isArray(s.path)?s.path:[];
  if(!path.length){panel.hidden=true;if(actions)actions.innerHTML='';return;}
  panel.hidden=!solutionVisible;
  if(actions){
    actions.innerHTML=`<button id="btnContinueSolution" class="sm pri">▶ ${s.status==='solved'?'Chạy theo đường giải':'Đi đến bước kẹt rồi tự giải tiếp'}</button>`;
    $('#btnContinueSolution').onclick=()=>jumpToSolutionPath(path);
  }
  if(summary){
    const tail=s.status==='solved'?' · đường giải tìm được':` · đường đi tham khảo đến bước bị kẹt${s.reached!=null?` (${s.reached} bước)`:''}`;
    summary.textContent=`${path.length} bước${tail}`;
  }
  steps.innerHTML=solutionPathRows(L,path);
}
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
  if(mys)h+=`<div class="muted">❓ Thẻ bí ẩn: <b>${mys}</b> (tự lật khi một thẻ kề sát được di chuyển đi)</div>`;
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
let solveJob=null;   // {L, fp, stop}: lần check đang chạy nền
function cancelSolve(){if(solveJob){solveJob.stop();solveJob=null;}}
function runSolve(){
  cancelSolve();const L=cur(),fp=analysisFingerprint(L);
  const stop=startCheck(L,out=>{solveJob=null;saveAnalysis(fp,analysisResult(out));renderSolve();renderLevels();});
  solveJob={L,fp,stop};renderSolve();
}
function renderSolve(){
  const L=typeof canvasPreviewLevel==='function'?canvasPreviewLevel():cur(),b=$('#solveBox');
  if(solveJob&&analysisFingerprint(solveJob.L)!==solveJob.fp)cancelSolve();   // level đã đổi, kết quả không còn đúng
  if(typeof transformState!=='undefined'&&transformState.canvasPreview){b.innerHTML='<div class="muted">Đang xem '+(transformState.canvasPreview==='draft'?'bản nháp':'bản gốc')+' – kiểm tra đã đổi theo bản đang hiển thị.</div>';return;}
  const known=analysisOf(L);if(known.solve)lastSolve=known.solve;
  const s=lastSolve,busy=solveJob&&solveJob.L===L,hasPath=s&&Array.isArray(s.path)&&s.path.length;
  let h=`<div class="row" style="margin-top:8px">${busy?'<button id="btnSolveStop" class="sm">✕ Hủy</button>':'<button id="btnSolve" class="sm pri">▶ Check solvable</button>'}`;
  if(hasPath)h+=`<button id="btnShowSolution" class="sm">${s.status==='solved'?'🧭 Xem lời giải':'🧭 Xem đường đi đã tìm'}</button>`;
  if(s&&s.status==='solved')h+=`<button id="btnSetMoves" class="sm">Đặt moves = ${s.minMoves} + dư</button>`;
  h+='</div>';
  if(busy)h+='<div class="msg warn">Đang tìm đường giải… bạn vẫn có thể làm việc khác.</div>';
  if(s){
    if(s.status==='solved'){
      h+=`<div class="msg ok">✓ Giải được trong <b>${s.minMoves}</b> lượt${s.exact?' – đây là số lượt tối thiểu':` (tối thiểu có thể thấp hơn, từ ${s.lowerBound})`}. Dùng ô chờ ${s.slotMoves} lần${s.swapMoves?`, Swap ${s.swapMoves} lần`:''}.</div>`;
      if(L.moves<s.lowerBound)h+=`<div class="msg bad">Moves hiện tại (${L.moves}) ít hơn tối thiểu (${s.lowerBound}) → không thể thắng.</div>`;
      else if(L.moves<s.minMoves)h+=`<div class="msg warn">Moves hiện tại (${L.moves}) ít hơn lời giải tốt nhất tìm được (${s.minMoves}) → chưa chắc thắng được.</div>`;
      else h+=`<div class="msg ok" style="background:#f0f6ff;color:#1c2a45">Moves hiện tại ${L.moves} (dư ${L.moves-s.minMoves} so với lời giải này).</div>`;
      if(known.sim)h+=`<div class="muted" title="Người chơi mô phỏng xếp thẻ khớp khi thấy, đôi khi đi nhầm và không dùng Swap. Chưa tính giới hạn moves.">Độ khó: <b>${known.score}/100 · ${known.tier}</b> – người chơi mô phỏng thắng ${Math.round(known.sim.clear*100)}% số ván.</div>`;
    }
    else if(s.status==='unsolvable')h+='<div class="msg bad">✗ Không có cách giải với bố cục này (đã thử hết mọi nước đi).</div>';
    else if(s.status==='invalid')h+='<div class="msg bad">Thiếu thẻ cho một số chủ đề – chưa thể giải.</div>';
    else h+=`<div class="msg warn">⚠ Đã duyệt <b>${s.nodes||0}</b> trạng thái nhưng chưa kết luận được. Đây không phải kết luận không giải được.${hasPath?` Đã ghi lại ${s.path.length} bước đầu để xem và tự chơi tiếp.`:''}</div>`;
  }
  b.innerHTML=h;
  const show=$('#btnShowSolution');if(show)show.onclick=()=>{solutionVisible=!solutionVisible;renderSolutionPanel();};
  renderSolutionPanel();
  const run=$('#btnSolve'),stop=$('#btnSolveStop');if(run)run.onclick=runSolve;if(stop)stop.onclick=()=>{cancelSolve();renderSolve();};
  const sm=$('#btnSetMoves');if(sm)sm.onclick=()=>{L.moves=s.minMoves+(+$('#genSlack').value||0);markDirty(L);renderSettings();save();renderStats();renderSolve();renderJSON();toast('Đã đặt moves = '+L.moves);};
}
function renderJSON(){const ta=$('#json');if(document.activeElement===ta)return;ta.value=JSON.stringify(exportLevel(cur(),store.cur),null,2);}

$('#solutionClose').onclick=()=>{solutionVisible=false;renderSolutionPanel();};
