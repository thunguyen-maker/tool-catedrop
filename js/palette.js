/* ================= palette ================= */
function renderPalette(){
  const box=$('#palette');box.innerHTML='';
  let cat=catById(brush.topic)||catalogLib(brush.topic);
  if(!cat){const t=cur().topics[0];cat=t&&(catById(t.id)||catalogLib(t.id))||catalogLib('c1009');}
  const iconsForCat=paletteIcons(cat);
  if(brush.topic!==cat.id||!brush.icon||!iconsForCat.includes(brush.icon)){brush.topic=cat.id;brush.icon=iconsForCat[0]||cat.icons[0];}
  const eb=brush.element&&ELEMENTS[brush.element];
  $('#brushPrev').innerHTML=iconHtml(brush.icon)+' '+esc(cat?cat.name:'')+(eb?' '+eb.badge+(eb.param?(eb.param.colors?' '+lockName(brushParam()):brushParam()):''):'');
  renderElementPicker();
  $('#toolBrush').className=tool==='brush'?'on':'';$('#toolErase').className=tool==='erase'?'on':'';$('#toolSelect').className=tool==='select'?'on':'';
  const chips=el('div','chips');
  /* chip = các chủ đề đang có trong level này */
  cur().topics.map(t=>catById(t.id)||catalogLib(t.id)).filter(c=>paletteIcons(c).length).forEach(c=>{const b=el('button','chip'+(c.id===brush.topic?' on':''),`<i class="dotc" style="background:${c.color}"></i>${esc(c.name)}`);
    b.onclick=()=>{brush.topic=c.id;brush.icon=c.icons[0]||'❓';tool='brush';renderPalette();};chips.append(b);});
  box.append(chips);
  box.append(catalogSearch());
  const icons=el('div','icons');
  const usedIcons=new Set(cur().cols.flat().map(k=>k.icon));
  iconsForCat.forEach(ic=>{const b=el('button',(ic===brush.icon?'on':'')+(usedIcons.has(ic)?' used':''),iconHtml(ic));b.title=usedIcons.has(ic)?'Ảnh này đã có trên bàn':'';
    b.onclick=()=>{brush.icon=ic;tool='brush';renderPalette();};
    icons.append(b);});
  box.append(icons);
  const addT=el('button','sm','＋ Thêm "'+cat.name+'" làm chủ đề yêu cầu');addT.style.marginTop='4px';
  addT.onclick=()=>{const L=cur();if(L.topics.some(t=>t.id===cat.id))return toast('Chủ đề này đã có trong level');
    L.topics.push({id:cat.id,name:cat.name,required:6});changed();renderTopics();toast('Đã thêm chủ đề '+cat.name);};
  box.append(addT);
}

/* ---- tìm chủ đề trong danh mục Catedrop ---- */
function catalogSearch(){
  const wrap=el('div','catsearch'),inp=el('input');inp.placeholder='🔎 Tìm chủ đề Catedrop ('+CATALOG.length+') – vd: flower, sushi…';inp.value=window._catQ||'';
  const themeRow=el('div','cat-theme-filters'),theme=el('select'),child=el('select');themeRow.append(theme,child);wrap.append(themeRow);
  const res=el('div','catres');
  const fill=()=>{res.innerHTML='';const q=(window._catQ||'').trim().toLowerCase(),pt=theme.value,ct=child.value;
    if(!q&&!pt){res.append(el('div','hint','Gõ tên hoặc chọn theme. Chọn 1 chủ đề → toàn bộ ảnh của nó hiện bên dưới để vẽ.'));return;}
    const hit=availablePaletteCatalog().map(c=>['c'+c[0],c[1],paletteIcons(catById('c'+c[0])||catalogLib('c'+c[0]))]).filter(c=>c[2].length&&(!q||c[1].toLowerCase().includes(q))&&(!pt||categoryThemeTags(c[1]).parents.includes(pt))&&(!ct||(categoryThemeTags(c[1]).children[pt]||[]).includes(ct)));
    hit.slice(0,40).forEach(c=>{const b=el('button','catitem',`<span class="ic">${iconHtml(c[2][0])}</span><span>${esc(c[1])}</span><small>${c[2].length}</small>`);
      b.onclick=()=>{const cat=catById(c[0])||catalogLib(c[0]);brush.topic=cat.id;brush.icon=paletteIcons(cat)[0];tool='brush';save();renderPalette();};res.append(b);});
    if(!hit.length)res.append(el('div','hint','Không thấy chủ đề nào.'));
    else if(hit.length>40)res.append(el('div','hint','…còn '+(hit.length-40)+' chủ đề nữa, gõ thêm để lọc.'));};
  inp.oninput=()=>{window._catQ=inp.value;fill();};
  setupThemeFilters(theme,child,window._catTheme||'',window._catThemeChild||'',(a,b)=>{window._catTheme=a;window._catThemeChild=b;fill();});
  fill();wrap.append(inp,res);return wrap;
}

/* Ảnh thẻ chỉ lấy từ thư mục Art đi kèm bộ level. */
