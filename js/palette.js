/* ================= palette ================= */
function renderPalette(){
  const box=$('#palette');box.innerHTML='';
  let cat=catById(brush.topic)||catalogLib(brush.topic);
  if(!cat){const t=cur().topics[0];cat=t&&(catById(t.id)||catalogLib(t.id))||catalogLib('c1009');}
  if(brush.topic!==cat.id||!brush.icon){brush.topic=cat.id;brush.icon=cat.icons[0];}
  const eb=brush.element&&ELEMENTS[brush.element];
  $('#brushPrev').innerHTML=iconHtml(brush.icon)+' '+esc(cat?cat.name:'')+(eb?' '+eb.badge:'');
  renderElementPicker();
  $('#toolBrush').className=tool==='brush'?'on':'';$('#toolErase').className=tool==='erase'?'on':'';
  const chips=el('div','chips');
  /* chip = các chủ đề đang có trong level này */
  cur().topics.map(t=>catById(t.id)||catalogLib(t.id)).filter(Boolean).forEach(c=>{const b=el('button','chip'+(c.id===brush.topic?' on':''),`<i class="dotc" style="background:${c.color}"></i>${esc(c.name)}`);
    b.onclick=()=>{brush.topic=c.id;brush.icon=c.icons[0]||'❓';tool='brush';renderPalette();};chips.append(b);});
  box.append(chips);
  box.append(catalogSearch());
  const icons=el('div','icons');
  const usedIcons=new Set(cur().cols.flat().map(k=>k.icon));
  cat.icons.forEach(ic=>{const b=el('button',(ic===brush.icon?'on':'')+(usedIcons.has(ic)?' used':''),iconHtml(ic));b.title=usedIcons.has(ic)?'Ảnh này đã có trên bàn':'';
    b.onclick=()=>{brush.icon=ic;tool='brush';renderPalette();};
    icons.append(b);});
  box.append(icons);
  const addT=el('button','sm','＋ Thêm "'+cat.name+'" làm chủ đề yêu cầu');addT.style.marginTop='4px';
  addT.onclick=()=>{const L=cur();if(L.topics.some(t=>t.id===cat.id))return toast('Chủ đề này đã có trong level');
    L.topics.push({id:cat.id,name:cat.name,required:6});changed();renderTopics();toast('Đã thêm chủ đề '+cat.name);};
  box.append(addT);
  box.append(manageSection(cat));
}

/* ---- tìm chủ đề trong danh mục Catedrop ---- */
function catalogSearch(){
  const wrap=el('div','catsearch'),inp=el('input');inp.placeholder='🔎 Tìm chủ đề Catedrop ('+CATALOG.length+') – vd: flower, sushi…';inp.value=window._catQ||'';
  const res=el('div','catres');
  const fill=()=>{res.innerHTML='';const q=(window._catQ||'').trim().toLowerCase();
    if(!q){res.append(el('div','hint','Gõ tên để tìm. Chọn 1 chủ đề → toàn bộ ảnh của nó hiện bên dưới để vẽ.'));return;}
    const mine=store.lib.filter(c=>c.custom).map(c=>['c'+c.id.slice(1),c.name,c.icons]);
    const hit=[...mine,...CATALOG.map(c=>['c'+c[0],c[1],c[2].map(v=>'img:'+c[0]+'/'+v)])].filter(c=>c[1].toLowerCase().includes(q));
    hit.slice(0,40).forEach(c=>{const b=el('button','catitem',`<span class="ic">${iconHtml(c[2][0])}</span><span>${esc(c[1])}</span><small>${c[2].length}</small>`);
      b.onclick=()=>{const cat=catById(c[0])||catalogLib(c[0]);brush.topic=cat.id;brush.icon=cat.icons[0];tool='brush';save();renderPalette();};res.append(b);});
    if(!hit.length)res.append(el('div','hint','Không thấy chủ đề nào.'));
    else if(hit.length>40)res.append(el('div','hint','…còn '+(hit.length-40)+' chủ đề nữa, gõ thêm để lọc.'));};
  inp.oninput=()=>{window._catQ=inp.value;fill();};
  fill();wrap.append(inp,res);return wrap;
}

/* ---- quản lý / tạo chủ đề mới ----
 * Một chủ đề trong data Catedrop gồm:  category (ID nhóm, số) · name (tên chủ đề = tên thẻ) · các ảnh thẻ: assets/cards/<category>/<variant>.webp
 * (variant = 0,1,2…). Mỗi thẻ trên bàn = { category, name, variant }.  "need" (số thẻ cần gom) đặt riêng cho từng level ở khung "Chủ đề yêu cầu". */
function nextCatId(){const ids=[...CAT_BY_ID.keys(),...store.lib.map(c=>/^c-?\d+$/.test(c.id)?+c.id.slice(1):0)];return Math.max(0,...ids)+1;}
function readArt(file){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const m=192,s=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/webp',0.85));};
  img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Không đọc được ảnh '+file.name));};img.src=u;});}
function manageSection(cat){
  const d=el('details');d.innerHTML=`<summary>Quản lý chủ đề / icon</summary>
    <div class="mgbox"><b>＋ Tạo chủ đề mới</b>
      <label>ID nhóm (category – số, không trùng data)<input id="ncId" type="number" value="${nextCatId()}"></label>
      <label>Tên chủ đề (name)<input id="ncName" placeholder="vd: Sushi"></label>
      <label>Ảnh thẻ (nhiều ảnh – lần lượt thành ảnh số 0,1,2…)<input id="ncFiles" type="file" accept="image/*" multiple></label>
      <label>…hoặc emoji (không bắt buộc, dán nhiều emoji)<input id="ncEmoji" placeholder="🌸🌺"></label>
      <button id="ncBtn" class="sm">Tạo chủ đề</button></div>
    ${cat.custom?`<div class="mgbox"><b>Chủ đề "${esc(cat.name)}" (tự tạo)</b>
      <label>Thêm ảnh thẻ<input id="ncAdd" type="file" accept="image/*" multiple></label>
      <label>Thêm emoji<input id="ncAddEmoji" placeholder="🌸🌺"><button id="ncAddEmojiBtn" class="sm">Thêm</button></label>
      <button id="ncDel" class="sm">Xóa chủ đề này</button></div>`:''}
    <div class="hint">Ảnh tự thêm được lưu trong trình duyệt (localStorage). Muốn dùng trong game thật, chép ảnh vào <code>assets/cards/&lt;ID&gt;/&lt;số&gt;.webp</code>.</div>`;
  const q=s=>d.querySelector(s);
  const addImgs=async(c,files)=>{const idn=+c.id.slice(1);let n=c.icons.filter(x=>x.startsWith('img:'+idn+'/')).length;
    for(const f of files){const key=idn+'/'+n;store.art[key]=await readArt(f);c.icons.push('img:'+key);n++;}};
  q('#ncBtn').onclick=async()=>{
    const idn=Math.trunc(+q('#ncId').value),name=q('#ncName').value.trim(),files=[...q('#ncFiles').files],em=splitEmoji(q('#ncEmoji').value);
    if(!Number.isFinite(idn)||!q('#ncId').value)return toast('Cần ID nhóm (số)');
    if(!name)return toast('Cần tên chủ đề');
    if(CAT_BY_ID.has(idn)||store.lib.some(c=>c.id==='c'+idn))return toast('ID '+idn+' đã tồn tại – chọn số khác');
    if(!files.length&&!em.length)return toast('Cần ít nhất 1 ảnh hoặc 1 emoji');
    try{const c={id:'c'+idn,name,color:randColor(),icons:[],custom:true};store.lib.push(c);
      await addImgs(c,files);em.forEach(x=>c.icons.push(x));
      brush.topic=c.id;brush.icon=c.icons[0];tool='brush';save();window._palOpen=true;renderPalette();renderTopics();toast('Đã tạo chủ đề '+name);}
    catch(e){store.lib=store.lib.filter(c=>c.id!=='c'+idn);toast(e.message);}};
  if(cat.custom){
    q('#ncAdd').onchange=async e=>{try{await addImgs(cat,[...e.target.files]);save();window._palOpen=true;renderPalette();}catch(err){toast(err.message);}};
    q('#ncAddEmojiBtn').onclick=()=>{const l=splitEmoji(q('#ncAddEmoji').value);if(!l.length)return;l.forEach(x=>{if(!cat.icons.includes(x))cat.icons.push(x);});save();window._palOpen=true;renderPalette();};
    q('#ncDel').onclick=()=>{const used=store.levels.some(L=>L.topics.some(t=>t.id===cat.id)||L.cols.flat().some(k=>k.topic===cat.id));
      if(used)return toast('Chủ đề đang được dùng trong level, không xóa được');if(!confirm('Xóa chủ đề "'+cat.name+'"?'))return;
      store.lib=store.lib.filter(c=>c!==cat);Object.keys(store.art).forEach(k=>{if(k.startsWith(cat.id.slice(1)+'/'))delete store.art[k];});
      brush={topic:'c1009',icon:'img:1009/0'};save();renderPalette();renderTopics();};
  }
  d.open=!!window._palOpen;d.ontoggle=()=>{window._palOpen=d.open;};return d;
}
