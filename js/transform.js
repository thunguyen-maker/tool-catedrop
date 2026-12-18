const transformState={mapping:new Map(),draft:null};
function transformCategories(){
  const L=cur(),cats=[...new Set(L.topics.map(t=>t.id))];
  if(!cats.length)return toast('Level chưa có category để biến đổi');
  const opts=availablePaletteCatalog().map(c=>({id:'c'+c[0],name:c[1]}));
  const rows=$('#transformRows');rows.innerHTML='';transformState.mapping=new Map(cats.map(id=>[id,id]));
  cats.forEach(id=>{
    const cat=catById(id)||catalogLib(id),row=el('label','transform-row');row.dataset.from=id;
    row.append(el('span','transform-from',cat?esc(cat.name):esc(id)));
    const sel=document.createElement('select');opts.forEach(o=>sel.add(new Option(o.name,o.id)));sel.value=id;
    sel.onchange=()=>transformState.mapping.set(id,sel.value);row.append(sel);rows.append(row);
  });
  $('#transformPreview').innerHTML='';$('#transformApply').disabled=true;$('#transformDialog').showModal();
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
  const box=$('#transformPreview');box.innerHTML='<div class="msg ok">Bản nháp đã tạo. Vị trí card, element, hàng úp và moves được giữ nguyên.</div>';
  const grid=el('div','transform-preview');L.cols.forEach((col,c)=>{const d=el('div','transform-col');d.append(el('b','',`Cột ${c+1}`));col.forEach(card=>{const x=el('div','transform-card');x.innerHTML=iconHtml(card.icon,card.art);x.title=card.topic;d.append(x);});grid.append(d);});box.append(grid);
}
$('#lvTransform').onclick=transformCategories;
$('#transformClose').onclick=()=>$('#transformDialog').close();
$('#transformBuild').onclick=()=>{try{transformState.draft=transformedLevel(cur(),transformState.mapping);renderTransformPreview(transformState.draft);$('#transformApply').disabled=false;}catch(e){toast('Không tạo được bản nháp: '+e.message);}};
$('#transformApply').onclick=()=>{if(!transformState.draft)return;store.levels[store.cur]=transformState.draft;markDirty(store.levels[store.cur]);transformState.draft=null;save();fullRender();$('#transformDialog').close();toast('Đã áp dụng bản biến đổi');};
