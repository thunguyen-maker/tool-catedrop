/* ================= level list ================= */
function levelDifficulty(L){
  const cards=L.cols.flat().length,hidden=L.cols.reduce((n,c,i)=>n+(i===TCOL?0:Math.max(0,c.length-visOf(i))),0);
  const gimmicks=L.cols.flat().filter(k=>k.element).length,score=Math.max(1,Math.min(100,Math.round(cards*.75+hidden*1.8+gimmicks*3+(5-L.waitSlots)*4)));
  return {score,tier:score<35?'Dễ':score<65?'Vừa':score<85?'Khó':'Rất khó'};
}
function renderLevels(){
  const box=$('#levels');box.innerHTML='';
  if(!store.levels.length){box.append(el('div','muted','Chưa mở level nào. Bấm “Mở nhanh level” để nạp bộ level.'));return;}
  store.levels.forEach((L,i)=>{
    const d=el('div','lv'+(i===store.cur?' on':'')),info=levelDifficulty(L);
    d.innerHTML=`<span class="n">${i+1}</span><span class="lv-main"><b class="t">${esc(L.name)}</b><small>Điểm ${info.score} · ${info.tier}${isDirty(L)?' · <em>Chưa lưu</em>':''}</small></span>`;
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
