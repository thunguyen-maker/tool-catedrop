/* ================= level list ================= */
function renderLevels(){
  const box=$('#levels');box.innerHTML='';
  if(!store.levels.length){box.append(el('div','muted','Chưa mở level nào. Bấm “Mở nhanh level” để nạp bộ level.'));return;}
  store.levels.forEach((L,i)=>{
    const d=el('div','lv'+(i===store.cur?' on':''));
    d.innerHTML=`<span class="n">${i+1}</span><span class="t">${esc(L.name)}</span>`;
    const mk=(txt,fn,dis)=>{const b=el('button','sm',txt);b.disabled=!!dis;b.onclick=e=>{e.stopPropagation();fn();};return b;};
    d.append(mk('↑',()=>moveLevel(i,-1),i===0),mk('↓',()=>moveLevel(i,1),i===store.levels.length-1),mk('✕',()=>delLevel(i)));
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
