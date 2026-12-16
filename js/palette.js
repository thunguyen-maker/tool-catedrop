/* ================= palette ================= */
function renderPalette(){
  const box=$('#palette');box.innerHTML='';
  const cat=catById(brush.topic)||store.lib[0];if(cat&&brush.topic!==cat.id){brush.topic=cat.id;brush.icon=cat.icons[0];}
  const eb=brush.element&&ELEMENTS[brush.element];
  $('#brushPrev').textContent=brush.icon+' '+(cat?cat.name:'')+(eb?' '+eb.badge:'');
  renderElementPicker();
  $('#toolBrush').className=tool==='brush'?'on':'';$('#toolErase').className=tool==='erase'?'on':'';
  const chips=el('div','chips');
  store.lib.forEach(c=>{const b=el('button','chip'+(c.id===brush.topic?' on':''),`<i class="dotc" style="background:${c.color}"></i>${esc(c.name)}`);
    b.onclick=()=>{brush.topic=c.id;brush.icon=c.icons[0]||'❓';tool='brush';renderPalette();};chips.append(b);});
  box.append(chips);
  const icons=el('div','icons');
  const usedIcons=new Set(cur().cols.flat().map(k=>k.icon));
  cat.icons.forEach(ic=>{const b=el('button',(ic===brush.icon?'on':'')+(usedIcons.has(ic)?' used':''),esc(ic));b.title=usedIcons.has(ic)?'Icon này đã có trên bàn':'Chuột phải để xóa icon khỏi chủ đề';
    b.onclick=()=>{brush.icon=ic;tool='brush';renderPalette();};
    b.oncontextmenu=e=>{e.preventDefault();if(confirm(`Xóa ${ic} khỏi "${cat.name}"?`)){cat.icons=cat.icons.filter(x=>x!==ic);if(brush.icon===ic)brush.icon=cat.icons[0]||'❓';save();renderPalette();}};
    icons.append(b);});
  box.append(icons);
  const d=el('details');d.innerHTML=`<summary>Quản lý chủ đề / icon</summary>
    <div class="row" style="margin-top:6px"><input id="addIc" placeholder="Dán emoji, vd: 🌸🌺" style="flex:1"><button id="addIcBtn" class="sm">+ vào "${esc(cat.name)}"</button></div>
    <div class="row" style="margin-top:6px"><input id="newCatName" placeholder="Tên chủ đề mới" style="width:130px"><input id="newCatIc" placeholder="emoji…" style="flex:1"><button id="newCatBtn" class="sm">Tạo</button></div>
    <div class="row" style="margin-top:6px"><button id="delCatBtn" class="sm">Xóa chủ đề "${esc(cat.name)}"</button></div>`;
  box.append(d);
  d.querySelector('#addIcBtn').onclick=()=>{const l=splitEmoji(d.querySelector('#addIc').value);if(!l.length)return;l.forEach(x=>{if(!cat.icons.includes(x))cat.icons.push(x);});save();renderPalette();};
  d.querySelector('#newCatBtn').onclick=()=>{
    const name=d.querySelector('#newCatName').value.trim();const l=splitEmoji(d.querySelector('#newCatIc').value);if(!name||!l.length)return toast('Cần tên và ít nhất 1 emoji');
    let id=name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'topic';
    let base=id,n=2;while(catById(id))id=base+'_'+n++;
    store.lib.push({id,name,color:randColor(),icons:l});brush={topic:id,icon:l[0]};save();renderPalette();renderTopics();};
  d.querySelector('#delCatBtn').onclick=()=>{
    const used=store.levels.some(L=>L.topics.some(t=>t.id===cat.id)||L.cols.flat().some(k=>k.topic===cat.id));
    if(used)return toast('Chủ đề đang được dùng trong level, không xóa được');
    if(store.lib.length<=1||!confirm(`Xóa chủ đề "${cat.name}"?`))return;
    store.lib=store.lib.filter(c=>c!==cat);brush={topic:store.lib[0].id,icon:store.lib[0].icons[0]};save();renderPalette();renderTopics();};
  d.open=!!window._palOpen;d.ontoggle=()=>{window._palOpen=d.open;};
}
