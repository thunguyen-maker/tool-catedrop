/* ================= topics panel ================= */
function makeTopicPicker(t,i,L){
  const wrap=el('div','topic-picker'),input=el('input');input.placeholder='🔎 Tìm nhóm...';const themeRow=el('div','topic-theme-filters'),theme=el('select'),child=el('select');themeRow.append(theme,child);wrap.append(themeRow);
  const current=el('button','topic-current'),results=el('div','topic-results');
  const setCurrent=()=>{const c=catById(t.id)||catalogLib(t.id),icons=paletteIcons(c),ic=icons[0]||c&&c.icons[0]||'';current.innerHTML=(ic?iconHtml(ic):'🖼️')+' '+esc(c?c.name:t.name);current.title='Bấm để chọn category khác';};
  const fill=()=>{results.innerHTML='';const q=input.value.trim().toLowerCase(),pt=theme.value,ct=child.value;
    const rows=availablePaletteCatalog().filter(c=>(!q||c[1].toLowerCase().includes(q))&&(!pt||categoryThemeTags(c[1]).parents.includes(pt))&&(!ct||(categoryThemeTags(c[1]).children[pt]||[]).includes(ct))).slice(0,50);
    rows.forEach(c=>{const id='c'+c[0];if(L.topics.some((x,k)=>k!==i&&x.id===id))return;const cat=catById(id)||catalogLib(id),ic=paletteIcons(cat)[0]||cat.icons[0],b=el('button','topic-result');b.innerHTML=(ic?iconHtml(ic):'🖼️')+'<span>'+esc(c[1])+'</span>';b.onclick=()=>{const old=catById(t.id),nw=catalogLib(id)||catById(id);if(old&&t.name===old.name)t.name=nw.name;t.id=id;markDirty(L);changed();renderTopics();};results.append(b);});
    if(!results.children.length)results.append(el('div','muted','Không thấy category đang dùng trong bộ level.'));};
  setupThemeFilters(theme,child,'','',()=>fill());
  setCurrent();current.onclick=()=>{results.hidden=!results.hidden;if(!results.hidden){input.focus();fill();}};input.oninput=fill;input.onfocus=()=>{results.hidden=false;fill();};
  results.hidden=true;wrap.append(current,input,results);return wrap;
}
/* Xóa chủ đề khỏi level + xóa luôn mọi thẻ của chủ đề đó (cả board lẫn stack bài úp).
 * Thẻ được gỡ khỏi editSlots (nguồn chính của editor); changed() tự đồng bộ lại L.cols và ghi vào lịch sử Undo (Ctrl+Z khôi phục). */
function removeTopic(L,i){
  const t=L.topics[i];if(!t)return;
  ensureEditorSlots(L);
  L.topics.splice(i,1);
  let n=0;
  if(!L.topics.some(x=>String(x.id)===String(t.id))){   // còn chủ đề khác cùng id thì giữ thẻ lại
    L.editSlots.forEach(col=>col.forEach((k,j)=>{if(k&&String(k.topic)===String(t.id)){col[j]=null;n++;}}));
  }
  selectedEditCell=null;selectedEditCells.clear();
  changed();renderTopics();
  toast(n?`Đã xóa chủ đề "${t.name}" và ${n} thẻ của chủ đề (Ctrl+Z để hoàn tác)`:`Đã xóa chủ đề "${t.name}"`);
}
function renderTopics(){
  const L=cur(),box=$('#topicsBox');box.innerHTML='';
  L.topics.forEach((t,i)=>{
    const row=el('div','trow'+(i<MAX_ACTIVE?' act':''));
    const dot=el('span','dotc');dot.style.background=catColor(t.id);
    const picker=makeTopicPicker(t,i,L);
    const rq=el('input');rq.type='number';rq.min=1;rq.value=t.required;rq.title='Số thẻ yêu cầu';rq.oninput=()=>{t.required=Math.max(1,+rq.value||1);markDirty(L);changed();};
    const ops=el('span','row');const b=(txt,fn,dis)=>{const x=el('button','sm',txt);x.disabled=!!dis;x.onclick=fn;return x;};
    ops.append(b('↑',()=>{[L.topics[i-1],L.topics[i]]=[L.topics[i],L.topics[i-1]];changed();renderTopics();},i===0),b('↓',()=>{[L.topics[i+1],L.topics[i]]=[L.topics[i],L.topics[i+1]];changed();renderTopics();},i===L.topics.length-1),b('✕',()=>removeTopic(L,i)));
    const nm=el('input');nm.value=t.name;nm.title='Tên hiển thị';nm.oninput=()=>{t.name=nm.value;markDirty(L);changed();};
    const ks=document.createElement('select');ks.title='Chìa khóa: hoàn thành chủ đề này sẽ mở mọi ổ khóa cùng màu';ks.className='keysel';ks.add(new Option('🔑 —',''));LOCK_COLORS.forEach((c,k)=>ks.add(new Option('🔑 '+c[0],k)));ks.value=hasKey(t)?String(lockIdx(t.key)):'';const paintKs=()=>{ks.style.borderColor=hasKey(t)?lockHex(t.key):'';ks.style.borderWidth=hasKey(t)?'2px':'';};paintKs();ks.onchange=()=>{if(ks.value==='')delete t.key;else t.key=+ks.value;paintKs();changed();};
    const badge=el('span','badge',i<MAX_ACTIVE?`#${i+1} · hiện từ đầu`:`#${i+1} · hàng chờ`);row.append(badge,dot,picker,rq);const r2=el('div');r2.style.cssText='grid-column:1/-1;display:flex;gap:6px';nm.style.flex='1';r2.append(nm,ks,ops);row.append(r2);box.append(row);
  });
  $('#addTopic').onclick=()=>{const b=catById(brush.topic),free=b&&!L.topics.some(t=>t.id===b.id)?b:(()=>{const c=availablePaletteCatalog().find(c=>!L.topics.some(t=>t.id==='c'+c[0]));return c&&catalogLib('c'+c[0]);})();if(!free)return;L.topics.push({id:free.id,name:free.name,required:4});changed();renderTopics();};
}
