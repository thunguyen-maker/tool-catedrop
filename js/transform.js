const transformArtCountCache=new Map(),transformBaseOptionsCache=new Map();
function invalidateTransformCaches(){transformArtCountCache.clear();transformBaseOptionsCache.clear();}
function getTransformBaseOptions(){
  const ids=[...usedPaletteIds()].sort(),key=ids.join('|');if(transformBaseOptionsCache.has(key))return transformBaseOptionsCache.get(key);
  const set=new Set(ids),out=(typeof CATALOG!=='undefined'?CATALOG:[]).filter(c=>set.has('c'+c[0])).map(c=>({id:'c'+c[0],name:c[1],artCount:transformArtCount('c'+c[0])})).filter(o=>o.artCount>0);
  transformBaseOptionsCache.set(key,out);return out;
}
const transformState={mapping:new Map(),draft:null,canvasPreview:null,options:{shuffleBoard:true,shuffleColumns:true,filterEnough:true,theme:'',themeChild:'',autoTheme:false,autoLayout:'both'}};
function makeTransformPicker(currentId,opts,onChange){
  const wrap=el('div','transform-picker'),input=el('input'),current=el('button','transform-current'),results=el('div','transform-results');
  const pageSize=20;let filtered=[],cursor=0,query='';
  input.placeholder='🔎 Nhập tên nhóm...';
  const catFor=id=>catById(id)||catalogLib(id);
  const drawCurrent=id=>{const c=catFor(id),ic=c&&((paletteIcons(c)[0])||c.icons[0]);current.innerHTML=(ic?iconHtml(ic):'🖼️')+' '+esc(c?c.name:id);};
  const closeOthers=()=>document.querySelectorAll('#transformRows .transform-results').forEach(x=>{if(x!==results)x.hidden=true;});
  const addMore=()=>{
    const end=Math.min(cursor+pageSize,filtered.length);
    for(;cursor<end;cursor++){
      const o=filtered[cursor],c=catFor(o.id),ic=c&&((paletteIcons(c)[0])||c.icons[0]);
      const b=el('button','transform-result');b.innerHTML=(ic?iconHtml(ic):'🖼️')+'<span class="transform-result-text"><b>'+esc(o.name)+'</b><small>'+esc(categoryThemeDisplay(o.name))+'</small></span>';
      b.onclick=()=>{drawCurrent(o.id);onChange(o.id);results.hidden=true;input.value='';closeOthers();};results.append(b);
    }
    const old=results.querySelector('.transform-more');if(old)old.remove();
    if(cursor<filtered.length){
      const more=el('div','transform-more',`Đang hiện ${cursor}/${filtered.length} nhóm · kéo xuống để tải thêm`);results.append(more);
    }
  };
  const fill=()=>{
    query=input.value.trim().toLowerCase();filtered=opts.filter(o=>!query||o.name.toLowerCase().includes(query));cursor=0;results.innerHTML='';
    if(!filtered.length){results.append(el('div','muted','Không tìm thấy nhóm.'));return;}
    addMore();
  };
  results.addEventListener('scroll',()=>{if(results.scrollTop+results.clientHeight>=results.scrollHeight-40)addMore();});
  /* Danh sách kết quả dùng position:fixed bám theo ô nhập để KHÔNG bị khung cuộn #transformRows cắt mất
   * (trước đây hàng ở cuối khung / theme đã lọc ít kết quả thì danh sách bị che, không bấm chọn được). Hết chỗ phía dưới thì mở lên phía trên. */
  const place=()=>{
    if(results.hidden)return;
    const r=input.getBoundingClientRect(),vh=innerHeight,below=vh-r.bottom-12,above=r.top-12,up=below<220&&above>below,space=Math.max(120,up?above:below);
    Object.assign(results.style,{position:'fixed',left:r.left+'px',width:r.width+'px',right:'auto',maxHeight:Math.min(330,space)+'px',zIndex:'1000'});
    if(up){results.style.top='auto';results.style.bottom=(vh-r.top+4)+'px';}else{results.style.bottom='auto';results.style.top=(r.bottom+4)+'px';}
  };
  results._place=place;
  const show=()=>{closeOthers();results.hidden=false;place();};
  drawCurrent(currentId);current.onclick=()=>{if(results.hidden){show();input.focus();fill();place();}else results.hidden=true;};
  input.onfocus=()=>{show();if(query!==input.value.trim().toLowerCase()||!results.children.length)fill();place();};
  input.oninput=()=>{if(results.hidden)show();fill();place();};
  results.hidden=true;wrap.append(current,input,results);return wrap;
}

function transformArtCount(id){
  if(transformArtCountCache.has(id))return transformArtCountCache.get(id);
  const c=catById(id)||catalogLib(id),icons=c&&c.icons||[],seen=new Set();
  icons.forEach(ic=>{
    const key=String(ic).startsWith('img:')?String(ic).slice(4):'';
    if(key&&((typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[key])||(typeof PACK_ART!=='undefined'&&PACK_ART[key])))seen.add(ic);
  });
  const n=seen.size;transformArtCountCache.set(id,n);return n;
}
function transformSourceNeed(L,id){
  const topic=L.topics.find(t=>String(t.id)===String(id));
  const cards=L.cols.flat().filter(k=>String(k.topic)===String(id)).length;
  return Math.max(Number(topic&&topic.required)||0,cards);
}
function categoryMatchesTransformTheme(name,parent='',child=''){
  if(!parent)return true;
  const tags=categoryThemeTags(name);
  if(!tags.parents.includes(parent))return false;
  return !child||(tags.children[parent]||[]).includes(child);
}
function transformThemeCanCover(L,baseOpts,parent,child=''){
  if(!parent)return true;
  const needs=[...new Set(L.topics.map(t=>String(t.id)))].map(id=>({id,need:transformSourceNeed(L,id)})).sort((a,b)=>b.need-a.need);
  const remaining=baseOpts.slice();
  for(const source of needs){
    const hit=remaining.filter(o=>o.id!==source.id&&o.artCount>=source.need&&categoryMatchesTransformTheme(o.name,parent,child)).sort((a,b)=>a.artCount-b.artCount)[0];
    if(!hit)return false;
    remaining.splice(remaining.indexOf(hit),1);
  }
  return true;
}
function eligibleTransformThemes(L,baseOpts){
  const groups=typeof CATEGORY_THEME_GROUPS==='undefined'?[]:CATEGORY_THEME_GROUPS;
  return groups.filter(g=>transformThemeCanCover(L,baseOpts,g.id));
}
function eligibleTransformChildren(L,baseOpts,parent){
  return categoryThemeChildren(parent).filter(ch=>transformThemeCanCover(L,baseOpts,parent,ch.id));
}
function categoryUsageStats(){
  const all=new Map(),recent=new Map(),recentStart=Math.max(0,store.levels.length-30);
  store.levels.forEach((L,i)=>{
    const ids=new Set([...(L.topics||[]).map(t=>String(t.id)),...(L.cols||[]).flat().filter(Boolean).map(k=>String(k.topic))]);
    ids.forEach(id=>{all.set(id,(all.get(id)||0)+1);if(i>=recentStart)recent.set(id,(recent.get(id)||0)+1);});
  });
  return {all,recent};
}
function autoFillRareRandomMapping(showToast=true){
  const L=cur(),cats=[...new Set(L.topics.map(t=>t.id))],sourceIds=new Set(cats),all=getTransformBaseOptions(),usage=categoryUsageStats(),reserved=new Set(sourceIds);let changed=0;
  cats.map(id=>({id,need:transformSourceNeed(L,id)})).sort((a,b)=>b.need-a.need).forEach(source=>{
    let candidates=all.filter(o=>!reserved.has(o.id)&&o.artCount>=source.need);
    // Sort primarily by usage in the last 30 levels, then by whole-pack usage.
    // Shuffle equal/near-equal candidates so the result is still random.
    candidates=candidates.map(o=>({...o,recent:usage.recent.get(o.id)||0,total:usage.all.get(o.id)||0,noise:Math.random()}))
      .sort((a,b)=>(a.recent-b.recent)||(a.total-b.total)||(a.noise-b.noise));
    if(candidates.length){
      const bestRecent=candidates[0].recent,bestTotal=candidates[0].total;
      const rare=candidates.filter(o=>o.recent<=bestRecent+1&&o.total<=bestTotal+2).slice(0,12);
      const chosen=rare[Math.floor(Math.random()*rare.length)]||candidates[0];
      transformState.mapping.set(source.id,chosen.id);reserved.add(chosen.id);changed++;
    }else transformState.mapping.set(source.id,source.id);
  });
  transformState.options.autoTheme=false;
  const auto=$('#transformAutoTheme');if(auto)auto.checked=false;
  if(showToast)toast(`Đã thay ${changed}/${cats.length} nhóm hiếm, không trùng nhau`);
  return changed>0;
}
function autoFillThemeMapping(showToast=true){
  const L=cur(),parent=transformState.options.theme,child=transformState.options.themeChild;
  if(!parent){if(showToast)toast('Hãy chọn Theme chính trước khi thay nhanh');return false;}
  const cats=[...new Set(L.topics.map(t=>t.id))];
  const all=getTransformBaseOptions();
  const reserved=new Set(cats),sourceIds=new Set(cats);let changed=0;
  cats.map(id=>({id,need:transformSourceNeed(L,id)})).sort((a,b)=>b.need-a.need).forEach(source=>{
    let candidates=all.filter(o=>!reserved.has(o.id)&&o.artCount>=source.need&&categoryMatchesTransformTheme(o.name,parent,child));
    if(!candidates.length)candidates=all.filter(o=>!reserved.has(o.id)&&o.artCount>=source.need&&categoryMatchesTransformTheme(o.name,parent,''));
    const chosen=shuffleArray(candidates)[0];
    if(chosen){transformState.mapping.set(source.id,chosen.id);reserved.add(chosen.id);changed++;}
    else transformState.mapping.set(source.id,source.id);
  });
  if(showToast)toast(`Đã thay ${changed}/${cats.length} nhóm không trùng nhau trong theme ${parent}${child?' · '+child:''}`);
  return changed>0;
}
function openTransformSettings(reset=true){
  const L=cur(),cats=[...new Set(L.topics.map(t=>t.id))];
  if(!cats.length)return toast('Level chưa có category để biến đổi');
  const baseOpts=getTransformBaseOptions();
  const themeSelect=$('#transformThemeFilter'),childSelect=$('#transformThemeChild');
  // Theme list is intentionally not filtered by whole-level coverage. The user
  // can choose any theme; each category row only shows replacements that have
  // enough art, and auto-fill uses as many compatible groups as it can find.
  const allThemes=typeof CATEGORY_THEME_GROUPS==='undefined'?[]:CATEGORY_THEME_GROUPS;
  if(themeSelect){
    themeSelect.innerHTML='<option value="">Chọn theme thay thế</option>'+allThemes.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('');
    themeSelect.value=transformState.options.theme||'';
  }
  const allChildren=transformState.options.theme?categoryThemeChildren(transformState.options.theme):[];
  if(childSelect){
    childSelect.innerHTML='<option value="">Tất cả theme phụ</option>'+allChildren.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('');
    childSelect.value=transformState.options.themeChild||'';
  }
  const rows=$('#transformRows');rows.innerHTML='';
  if(reset)transformState.mapping=new Map(cats.map(id=>[id,id]));
  cats.forEach(id=>{
    const cat=catById(id)||catalogLib(id),row=el('label','transform-row');row.dataset.from=id;
    const oldIcon=cat&&((paletteIcons(cat)[0])||cat.icons[0]);
    const need=transformSourceNeed(L,id);
    row.append(el('span','transform-from',`${oldIcon?iconHtml(oldIcon):'🖼️'} ${esc(cat?cat.name:id)}<small class="transform-need">Cần ${need} ảnh</small>`));
    const selected=transformState.mapping.get(id)||id;
    const opts=baseOpts.filter(o=>(!transformState.options.filterEnough||o.artCount>=need)&&categoryMatchesTransformTheme(o.name,transformState.options.theme,transformState.options.themeChild));
    row.append(makeTransformPicker(selected,opts,to=>transformState.mapping.set(id,to)));rows.append(row);
  });
  const sb=$('#transformShuffleBoard'),sc=$('#transformShuffleColumns'),fe=$('#transformFilterEnough'),at=$('#transformAutoTheme'),al=$('#transformAutoLayout');
  if(sb)sb.checked=!!transformState.options.shuffleBoard;
  if(sc)sc.checked=!!transformState.options.shuffleColumns;
  if(fe)fe.checked=!!transformState.options.filterEnough;
  if(at)at.checked=!!transformState.options.autoTheme;
  if(al)al.value=transformState.options.autoLayout||'';
  if(!$('#transformDialog').open)$('#transformDialog').showModal();
}
function transformCategories(){
  transformState.options={shuffleBoard:true,shuffleColumns:true,filterEnough:true,theme:'',themeChild:'',autoTheme:false,autoLayout:'both'};
  openTransformSettings(true);
}

function canvasPreviewLevel(){
  return transformState.canvasPreview==='draft'&&transformState.draft?transformState.draft:cur();
}
function refreshCanvasPreview(){
  const bar=$('#canvasPreviewBar');
  if(!transformState.canvasPreview||!transformState.draft){if(bar)bar.hidden=true;return;}
  if(bar)bar.hidden=false;
  document.body.classList.add('canvas-previewing');
  const draft=transformState.canvasPreview==='draft';
  const title=$('#canvasPreviewTitle'),status=$('#canvasPreviewStatus'),toggle=$('#canvasPreviewToggle');
  if(title)title.textContent=draft?'Bản nháp':'Bản gốc';
  if(status)status.textContent=draft?'Đang xem bản nháp – có thể so sánh với bản gốc':'Đang xem bản gốc – bấm để quay lại bản nháp';
  if(toggle)toggle.textContent=draft?'↔ Xem bản gốc':'↔ Xem bản nháp';
  renderEditor();renderStats(canvasPreviewLevel());renderSolve();
}
function showCanvasDraftPreview(){
  if(!transformState.draft)return;
  mode='edit';transformState.canvasPreview='draft';
  document.body.classList.remove('playing','preview-playing');
  $('#transformDialog').close();
  refreshCanvasPreview();
}
function clearCanvasPreview(discard=true){
  transformState.canvasPreview=null;
  document.body.classList.remove('canvas-previewing');
  if(discard)transformState.draft=null;
  const bar=$('#canvasPreviewBar');if(bar)bar.hidden=true;
  fullRender();
}
function transformedLevel(L,mapping){
  const out=clone(L),pools=new Map();
  const targetCat=id=>catById(id)||catalogLib(id);
  const variants=id=>{
    if(!pools.has(id)){
      const c=targetCat(id),a=paletteIcons(c);
      pools.set(id,a.length?a:(c?c.icons:[]));
    }
    return pools.get(id)||[];
  };

  // Nếu nhiều category cùng đổi về một nhóm, gộp chúng lại thay vì để
  // topics trùng ID. Required được cộng để khớp tổng số card sau biến đổi.
  const mergedTopics=new Map();
  out.topics.forEach(t=>{
    const to=mapping.get(t.id)||t.id,c=targetCat(to),prev=mergedTopics.get(to);
    if(prev)prev.required+=(+t.required||0);
    else mergedTopics.set(to,{...t,id:to,name:c?c.name:(t.name||to)});
  });
  out.topics=[...mergedTopics.values()];

  const columns=Array.isArray(out.editSlots)?out.editSlots:out.cols;
  const cards=columns.flat().filter(Boolean);
  const usedIcons=new Set();
  const setArt=(card,ic)=>{
    card.icon=ic;
    if(String(ic).startsWith('img:')){
      const key=String(ic).slice(4),art=typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[key];
      if(art)card.art=art;else delete card.art;
    }
  };

  // Bốc ảnh không lặp trên toàn level. Nếu ảnh cũ bị trùng hoặc category mới
  // được đổi, chọn một ảnh khác còn trống trong pool của category đích.
  cards.forEach(card=>{
    const oldTopic=card.topic,to=mapping.get(oldTopic)||oldTopic,pool=variants(to);
    const canKeep=card.icon&&pool.includes(card.icon)&&!usedIcons.has(card.icon);
    let chosen=canKeep?card.icon:null;
    if(!chosen)chosen=pool.find(ic=>!usedIcons.has(ic))||card.icon;
    if(chosen&&chosen!==card.icon)setArt(card,chosen);
    card.topic=to;
    if(chosen)usedIcons.add(chosen);
  });

  if(Array.isArray(out.editSlots))out.cols=out.editSlots.map(col=>col.filter(Boolean));

  // Không để card mồ côi: các card còn lại ngoài danh sách topics được thêm
  // thành một nhóm hợp lệ với số lượng đúng bằng số card đang có.
  const countsByTopic={};out.cols.flat().forEach(card=>{countsByTopic[card.topic]=(countsByTopic[card.topic]||0)+1;});
  const known=new Set(out.topics.map(t=>t.id));
  Object.entries(countsByTopic).forEach(([id,n])=>{
    if(known.has(id))return;
    const c=targetCat(id);
    out.topics.push({id,name:c?c.name:id,required:n});
  });
  return applyLayoutTransforms(out,transformState.options);
}
function shuffleArray(a){
  if(a.length<2)return a;
  const before=a.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  if(a.every((x,i)=>x===before[i]))[a[0],a[1]]=[a[1],a[0]];
  return a;
}
function applyLayoutTransforms(out,options){
  ensureEditorSlots(out);
  const cardsCols=out.editSlots;
  const cardCols=[0,1,3,4];
  if(options.shuffleBoard){
    cardCols.forEach(c=>{
      const start=out.hiddenRows,end=Math.min(cardsCols[c].length,start+VIS);
      const board=cardsCols[c].slice(start,end),shuffled=shuffleArray(board.slice());
      for(let i=0;i<shuffled.length;i++)cardsCols[c][start+i]=shuffled[i];
    });
    const active=boardTopicIndices(out).map(i=>out.topics[i].id);
    out.boardTopicOrder=shuffleArray(active.slice());
  }
  if(options.shuffleColumns){
    const order=shuffleArray(cardCols.slice());
    const snapshot=new Map(cardCols.map(c=>[c,cardsCols[c]]));
    cardCols.forEach((c,i)=>cardsCols[c]=snapshot.get(order[i]));
  }
  out.cols=cardsCols.map(col=>col.filter(Boolean));
  return out;
}
function renderTransformPreview(L){
  const old=store.levels[store.cur];store.levels[store.cur]=L;
  let markup='',statsMarkup='';
  try{
    ensureEditorSlots(L);renderEditor();renderStats();
    markup=$('#stage').innerHTML;statsMarkup=$('#stats').innerHTML;
  }finally{
    store.levels[store.cur]=old;renderEditor();renderStats();
  }
  const box=$('#transformPreview');box.innerHTML='<div class="msg ok">Bản nháp đầy đủ của level: giữ nguyên vị trí card, hàng úp, element và moves.</div><div class="transform-preview-check"><h4>Kiểm tra bản nháp</h4><div class="transform-preview-check-body"></div></div><div class="transform-editor-preview"></div>';
  box.querySelector('.transform-editor-preview').innerHTML=markup;
  box.querySelector('.transform-preview-check-body').innerHTML=statsMarkup;
}
$('#lvTransform').onclick=transformCategories;
$('#transformClose').onclick=()=>$('#transformDialog').close();
$('#transformShuffleBoard').onchange=e=>{transformState.options.shuffleBoard=e.target.checked;};
$('#transformShuffleColumns').onchange=e=>{transformState.options.shuffleColumns=e.target.checked;};
$('#transformFilterEnough').onchange=e=>{transformState.options.filterEnough=e.target.checked;openTransformSettings(false);};
$('#transformAutoTheme').onchange=e=>{transformState.options.autoTheme=e.target.checked;};
$('#transformAutoLayout').onchange=e=>{transformState.options.autoLayout=e.target.value;};
$('#transformAutoFill').onclick=()=>{autoFillThemeMapping(true);openTransformSettings(false);};
$('#transformRareRandom').onclick=()=>{autoFillRareRandomMapping(true);openTransformSettings(false);};
$('#transformThemeFilter').onchange=e=>{transformState.options.theme=e.target.value;transformState.options.themeChild='';openTransformSettings(false);};
$('#transformThemeChild').onchange=e=>{transformState.options.themeChild=e.target.value;openTransformSettings(false);};
$('#transformBuild').onclick=()=>{try{if(transformState.options.autoTheme)autoFillThemeMapping(false);const mode=transformState.options.autoLayout;if(mode){transformState.options.shuffleBoard=mode==='board'||mode==='both';transformState.options.shuffleColumns=mode==='columns'||mode==='both';}transformState.draft=transformedLevel(cur(),transformState.mapping);showCanvasDraftPreview();}catch(e){toast('Không tạo được bản nháp: '+e.message);}};
function applyTransformDraft(){
  if(!transformState.draft)return;
  store.levels[store.cur]=transformState.draft;markDirty(store.levels[store.cur]);lastSolve=null;transformState.draft=null;transformState.canvasPreview=null;document.body.classList.remove('canvas-previewing');save();fullRender();toast('Đã áp dụng bản biến đổi');
}
$('#transformPreviewApply').onclick=applyTransformDraft;
$('#transformPreviewPlay').onclick=()=>{if(!transformState.draft)return;$('#transformPreviewDialog').close();mode='play';$('#tabEdit').className='';$('#tabPlay').className='on';startPlay(transformState.draft);};
$('#transformPreviewEdit').onclick=()=>{$('#transformPreviewDialog').close();openTransformSettings(false);};
$('#transformPreviewClose').onclick=()=>$('#transformPreviewDialog').close();
$('#canvasPreviewToggle').onclick=()=>{if(!transformState.draft)return;transformState.canvasPreview=transformState.canvasPreview==='draft'?'original':'draft';refreshCanvasPreview();};
$('#canvasPreviewPlay').onclick=()=>{if(!transformState.draft)return;mode='play';$('#tabEdit').className='';$('#tabPlay').className='on';startPlay(transformState.draft);};
$('#canvasPreviewApply').onclick=applyTransformDraft;
$('#canvasPreviewEdit').onclick=()=>{if(!transformState.draft)return;transformState.canvasPreview=null;document.body.classList.remove('canvas-previewing');$('#canvasPreviewBar').hidden=true;openTransformSettings(false);};
$('#canvasPreviewClose').onclick=()=>clearCanvasPreview(true);
function returnToTransformDraft(){
  if(!transformState.draft)return;
  clearInterval(adTimer);P=null;mode='edit';
  document.body.classList.remove('playing','preview-playing');
  showCanvasDraftPreview();
}

/* Danh sách chọn nhóm (fixed): đặt lại vị trí khi cuộn / đổi cỡ cửa sổ, đóng khi bấm ra ngoài. */
(function(){
  const reflow=()=>document.querySelectorAll('#transformRows .transform-results:not([hidden])').forEach(x=>x._place&&x._place());
  const rows=$('#transformRows');if(rows)rows.addEventListener('scroll',reflow,{passive:true});
  addEventListener('resize',reflow);
  document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.transform-picker'))return;document.querySelectorAll('#transformRows .transform-results').forEach(x=>{x.hidden=true;});},true);
})();
