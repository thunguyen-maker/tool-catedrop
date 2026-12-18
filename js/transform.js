const transformState={mapping:new Map(),draft:null};
function makeTransformPicker(currentId,opts,onChange){
  const wrap=el('div','transform-picker'),input=el('input'),current=el('button','transform-current'),results=el('div','transform-results');
  input.placeholder='🔎 Nhập tên nhóm...';
  const catFor=id=>catById(id)||catalogLib(id);
  const drawCurrent=id=>{const c=catFor(id),ic=c&&((paletteIcons(c)[0])||c.icons[0]);current.innerHTML=(ic?iconHtml(ic):'🖼️')+' '+esc(c?c.name:id);};
  const closeOthers=()=>document.querySelectorAll('#transformRows .transform-results').forEach(x=>{if(x!==results)x.hidden=true;});
  const fill=()=>{results.innerHTML='';const q=input.value.trim().toLowerCase();opts.filter(o=>!q||o.name.toLowerCase().includes(q)).slice(0,60).forEach(o=>{
    const c=catFor(o.id),ic=c&&((paletteIcons(c)[0])||c.icons[0]),b=el('button','transform-result');b.innerHTML=(ic?iconHtml(ic):'🖼️')+'<span>'+esc(o.name)+'</span>';b.onclick=()=>{drawCurrent(o.id);onChange(o.id);results.hidden=true;input.value='';closeOthers();};results.append(b);
  });if(!results.children.length)results.append(el('div','muted','Không tìm thấy nhóm.'));};
  drawCurrent(currentId);current.onclick=()=>{closeOthers();results.hidden=!results.hidden;if(!results.hidden){input.focus();fill();}};input.onfocus=()=>{closeOthers();results.hidden=false;fill();};input.oninput=fill;results.hidden=true;wrap.append(current,input,results);return wrap;
}
function transformCategories(){
  const L=cur(),cats=[...new Set(L.topics.map(t=>t.id))];
  if(!cats.length)return toast('Level chưa có category để biến đổi');
  const opts=availablePaletteCatalog().map(c=>({id:'c'+c[0],name:c[1]}));
  const rows=$('#transformRows');rows.innerHTML='';transformState.mapping=new Map(cats.map(id=>[id,id]));
  cats.forEach(id=>{
    const cat=catById(id)||catalogLib(id),row=el('label','transform-row');row.dataset.from=id;
    const oldIcon=cat&&((paletteIcons(cat)[0])||cat.icons[0]);row.append(el('span','transform-from',`${oldIcon?iconHtml(oldIcon):'🖼️'} ${esc(cat?cat.name:id)}`));
    row.append(makeTransformPicker(id,opts,to=>transformState.mapping.set(id,to)));rows.append(row);
  });
  $('#transformPreview').innerHTML='';$('#transformApply').disabled=true;$('#transformPlay').disabled=true;$('#transformDialog').showModal();
}
function transformedLevel(L,mapping){
  const out=clone(L),pools=new Map();
  const targetCat=id=>catById(id)||catalogLib(id);
  const variants=id=>{if(!pools.has(id)){const c=targetCat(id),a=paletteIcons(c);pools.set(id,a.length?a:(c?c.icons:[]));}return pools.get(id)||[];};
  out.topics.forEach(t=>{const to=mapping.get(t.id)||t.id;if(to!==t.id){const c=targetCat(to);t.id=to;t.name=c?c.name:to;}});
  out.cols.forEach(col=>col.forEach(card=>{
    const to=mapping.get(card.topic);if(!to||to===card.topic)return;
    const pool=variants(to);card.topic=to;
    if(pool.length){const ic=pool[Math.floor(Math.random()*pool.length)];card.icon=ic;const key=ic.slice(4),art=typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[key];if(art)card.art=art;else delete card.art;}
  }));
  return out;
}
function renderTransformPreview(L){
  const old=store.levels[store.cur];store.levels[store.cur]=L;renderEditor();const markup=$('#stage').innerHTML;store.levels[store.cur]=old;renderEditor();
  const box=$('#transformPreview');box.innerHTML='<div class="msg ok">Bản nháp đầy đủ của level: giữ nguyên vị trí card, hàng úp, element và moves.</div><div class="transform-editor-preview"></div>';
  box.querySelector('.transform-editor-preview').innerHTML=markup;
}
$('#lvTransform').onclick=transformCategories;
$('#transformClose').onclick=()=>$('#transformDialog').close();
$('#transformBuild').onclick=()=>{try{transformState.draft=transformedLevel(cur(),transformState.mapping);renderTransformPreview(transformState.draft);$('#transformApply').disabled=false;$('#transformPlay').disabled=false;}catch(e){toast('Không tạo được bản nháp: '+e.message);}};
$('#transformApply').onclick=()=>{if(!transformState.draft)return;store.levels[store.cur]=transformState.draft;markDirty(store.levels[store.cur]);transformState.draft=null;save();scheduleAnalysis();fullRender();$('#transformDialog').close();toast('Đã áp dụng bản biến đổi');};

$('#transformPlay').onclick=()=>{if(!transformState.draft)return;$('#transformDialog').close();mode='play';$('#tabEdit').className='';$('#tabPlay').className='on';startPlay(transformState.draft);};
