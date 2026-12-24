/* ================= level list ================= */
function levelPrimaryTheme(L){
  const counts=new Map(),order=[];
  (L&&L.topics||[]).forEach(t=>{
    const tags=typeof categoryThemeTags==='function'?categoryThemeTags(t.name):{parents:['other']};
    tags.parents.filter(id=>id!=='other').forEach(id=>{if(!counts.has(id))order.push(id);counts.set(id,(counts.get(id)||0)+1);});
  });
  const id=order.sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0))[0]||'other';
  const group=typeof CATEGORY_THEME_GROUPS!=='undefined'&&CATEGORY_THEME_GROUPS.find(x=>x.id===id);
  return {id,name:group?group.name:'Khác',count:counts.get(id)||0};
}
function levelDifficulty(L){
  return analysisOf(L);
}
function difficultyLabel(d){
  if(!d||d.status==='pending')return 'Chưa check';
  if(d.status==='solved')return `${d.tier||'Đã check'} · ${d.score||0}/100`;
  if(d.status==='estimated')return 'Chưa kết luận';
  if(d.status==='invalid')return 'Thiếu thẻ';
  if(d.status==='unsolvable')return 'Không giải được';
  return d.tier||d.status||'Chưa check';
}
function difficultyClass(d){return d.status==='solved'?'ok':d.status==='estimated'?'warn':d.status==='unsolvable'||d.status==='invalid'?'bad':'pending';}
function renderLevels(){
  const box=$('#levels');box.innerHTML='';
  if(!store.levels.length){box.append(el('div','muted','Chưa mở level nào. Bấm “Mở nhanh level” để nạp bộ level.'));return;}
  store.levels.forEach((L,i)=>{
    const d=el('div','lv'+(i===store.cur?' on':'')),diff=levelDifficulty(L),theme=levelPrimaryTheme(L);
    const tierClass=difficultyClass(diff);
    d.innerHTML=`<span class="n">${i+1}</span><span class="lv-main"><b class="t">${esc(L.name)}</b><small class="lv-meta"><span class="lv-theme">${esc(theme.name)}</span><span class="lv-diff ${tierClass}">${esc(difficultyLabel(diff))}</span>${isDirty(L)?'<em>Chưa lưu</em>':''}</small></span>`;
    if(L._isNew){const x=el('button','lv-delete','×');x.title='Xóa level mới';x.onclick=e=>{e.stopPropagation();delLevel(i);};d.append(x);}
    d.onclick=()=>switchLevel(i);box.append(d);
  });
}

function switchLevel(i){store.cur=i;lastSolve=null;save();fullRender();}
function moveLevel(i,d){const j=i+d;if(j<0||j>=store.levels.length)return;const a=store.levels;[a[i],a[j]]=[a[j],a[i]];if(store.cur===i)store.cur=j;else if(store.cur===j)store.cur=i;save();renderLevels();renderJSON();}
function delLevel(i){
  if(!confirm(`Xóa "${store.levels[i].name}"?`))return;
  store.levels.splice(i,1);if(!store.levels.length)store.levels.push(newLevel('Level 1'));
  store.cur=clamp(store.cur,0,store.levels.length-1);if(store.cur>i)store.cur--;store.cur=clamp(store.cur,0,store.levels.length-1);
  lastSolve=null;save();fullRender();
}
