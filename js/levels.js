/* ================= level list ================= */
function levelDifficulty(L){const a=analysisOf(L);return {score:a.score,tier:a.tier,status:a.status,solve:a.solve};}

function renderLevels(){
  const box=$('#levels');box.innerHTML='';
  if(!store.levels.length){box.append(el('div','muted','Chưa mở level nào. Bấm “Mở nhanh level” để nạp bộ level.'));return;}
  store.levels.forEach((L,i)=>{
    const d=el('div','lv'+(i===store.cur?' on':'')),info=levelDifficulty(L);
    d.innerHTML=`<span class="n">${i+1}</span><span class="lv-main"><b class="t">${esc(L.name)}</b><small>Điểm ${info.score} · ${info.tier}${info.status==='solved'&&info.solve?` · giải ${info.solve.minMoves} lượt`:''}${info.status==='pending'?' · Đang chấm…':info.status==='estimated'?' · Ước tính':''}${isDirty(L)?' · <em>Chưa lưu</em>':''}</small></span>`;
    if(L._isNew){const x=el('button','lv-delete','×');x.title='Xóa level mới';x.onclick=e=>{e.stopPropagation();delLevel(i);};d.append(x);}
    d.onclick=()=>switchLevel(i);box.append(d);
  });
}

function switchLevel(i){store.cur=i;lastSolve=analysisOf(cur()).solve||null;save();fullRender();}
function moveLevel(i,d){const j=i+d;if(j<0||j>=store.levels.length)return;const a=store.levels;[a[i],a[j]]=[a[j],a[i]];if(store.cur===i)store.cur=j;else if(store.cur===j)store.cur=i;save();renderLevels();renderJSON();}
function delLevel(i){
  if(!confirm(`Xóa "${store.levels[i].name}"?`))return;
  store.levels.splice(i,1);if(!store.levels.length)store.levels.push(newLevel('Level 1'));
  store.cur=clamp(store.cur,0,store.levels.length-1);if(store.cur>i)store.cur--;store.cur=clamp(store.cur,0,store.levels.length-1);
  lastSolve=null;save();fullRender();
}
