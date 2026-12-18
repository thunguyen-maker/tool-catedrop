/* ================= editor board ================= */
function changed(){markDirty();lastSolve=null;save();if(mode==='edit')renderEditor();renderPalette();renderStats();renderSolve();renderJSON();renderLevels();}
const hasKey=t=>!!t&&t.key!==undefined&&t.key!==null&&t.key!=='';
function topicTileHtml(L,t,cnt){const cat=catById(t.id);return (hasKey(t)?`<span class="g-key" title="Chìa ${lockName(t.key)}">${gimg('key','',tint(t.key))}</span>`:'')+`<span class="cnt">${cnt}/${t.required}</span><span class="ico">${iconHtml(cat&&cat.icons[0]||'❓')}</span><span class="nm">${esc(t.name)}</span>`;}
function cardCell(L,c,d,hidden){
  const loc=locate(L,c,d),card=loc.i>=0?L.cols[c][loc.i]:null;
  const e=el('div','cell '+(hidden?'hcell ':'')+(card?'card':'empty'));
  e.dataset.c=c;e.dataset.d=d;e.dataset.i=loc.i;
  if(card){e.draggable=true;const d=elementOf(card);
    e.innerHTML=`<span class="ic">${iconHtml(card.icon,card.art)}</span>`+(d&&d.overlay&&!hidden?`<span class="g-ov g-${d.id}">${d.overlay(card)}</span>`:'')+`<i class="dot" style="background:${catColor(card.topic)}"></i>`+elementBadgeHtml(card);
    if(d)e.classList.add('el-'+d.id);e.title=card.topic+(d?` · ${d.name}`+(d.param?(d.param.colors?' '+lockName(card.color):' '+card.count):''):'');}
  return e;
}
// Ô trong vùng bài úp của cột giữa: chủ đề đang chờ. Hàng sát dưới = chủ đề #4, lên trên = #5, #6…
function queueCell(L,r,H){
  const q=L.topics.slice(MAX_ACTIVE),k=H-1-r,t=q[k];
  if(!t)return el('div','hgap');
  const cat=catById(t.id);
  const e=el('div','cell hcell qtile',`<span>${iconHtml(cat&&cat.icons[0]||'❓')}</span><b>${esc(t.name)}</b><i class="qn">#${MAX_ACTIVE+k+1}</i>`);
  e.title=`Chủ đề #${MAX_ACTIVE+k+1}: ${t.name} (${t.required} thẻ)`;
  if(hasKey(t))e.insertAdjacentHTML('beforeend',`<span class="g-key qk">${gimg('key','',tint(t.key))}</span>`);
  if(r===0&&q.length>H)e.insertAdjacentHTML('beforeend',`<em class="more" title="Còn ${q.length-H} chủ đề nữa trong hàng chờ">+${q.length-H}</em>`);
  return e;
}
function renderEditor(){
  const L=cur(),H=L.hiddenRows;const stage=$('#stage');stage.innerHTML='';
  const wrap=el('div','board edit');
  wrap.append(el('div','hint','Khối xanh = <b>bài úp</b> (người chơi không thấy). Cột giữa = <b>các chủ đề kế tiếp</b> (#4, #5…) sẽ xuất hiện khi hoàn thành chủ đề phía dưới.'));
  if(H>0){const hz=el('div','hzone');for(let r=0;r<H;r++)for(let c=0;c<COLS;c++)hz.append(c===TCOL?queueCell(L,r,H):cardCell(L,c,r,true));wrap.append(hz);}
  const grid=el('div','grid');
  for(let v=0;v<VIS;v++)for(let c=0;c<COLS;c++){
    if(c===TCOL){
      if(v<TOPIC_ROWS){const t=L.topics[v];grid.append(el('div','cell tile'+(t?'':' empty'),t?topicTileHtml(L,t,0):''));}
      else grid.append(el('div','cell free','<span>▶</span>free'));
      continue;
    }
    grid.append(cardCell(L,c,H+v,false));
  }
  wrap.append(grid);
  const sr=el('div','slotsrow');sr.style.setProperty('--n',L.waitSlots+L.adSlots);
  for(let i=0;i<L.waitSlots;i++)sr.append(el('div','cell slot'));
  for(let i=0;i<L.adSlots;i++){const e=el('div','cell slot locked','<span>▶</span>free');e.title='Ô khóa – mở bằng xem quảng cáo';sr.append(e);}
  wrap.append(sr);
  const ab=el('div','adbar');
  const addB=el('button','','＋ Thêm ô quảng cáo'),delB=el('button','','－ Bớt');
  addB.disabled=L.adSlots>=3;delB.disabled=L.adSlots<=0;
  addB.title='Thêm 1 ô chờ khóa (mở bằng xem quảng cáo), tối đa 3';
  addB.onclick=()=>{if(L.adSlots<3){L.adSlots++;renderSettings();changed();}};
  delB.onclick=()=>{if(L.adSlots>0){L.adSlots--;renderSettings();changed();}};
  ab.append(addB,delB,el('span','',`${L.adSlots}/3 ô quảng cáo`));
  wrap.append(ab);
  wrap.addEventListener('click',e=>{const c=e.target.closest('.cell[data-c]');if(c)paint(+c.dataset.c,+c.dataset.d);});
  wrap.addEventListener('contextmenu',e=>{const c=e.target.closest('.cell[data-c]');if(!c)return;e.preventDefault();paint(+c.dataset.c,+c.dataset.d,true);});
  wrap.addEventListener('dragstart',e=>{const c=e.target.closest('.cell[data-c]');if(!c||+c.dataset.i<0){e.preventDefault();return;}e.dataTransfer.setData('text/plain',c.dataset.c+','+c.dataset.i);e.dataTransfer.effectAllowed='move';});
  wrap.addEventListener('dragover',e=>{if(e.target.closest('.cell[data-c]'))e.preventDefault();});
  wrap.addEventListener('drop',e=>{const c=e.target.closest('.cell[data-c]');if(!c)return;e.preventDefault();
    const[sc,si]=e.dataTransfer.getData('text/plain').split(',').map(Number);if(isNaN(sc))return;moveCard(sc,si,+c.dataset.c,+c.dataset.d);});
  stage.append(wrap);
}
function paint(c,d,forceErase){
  const L=cur(),col=L.cols[c],loc=locate(L,c,d);
  if(tool==='erase'||forceErase){if(loc.i<0)return;col.splice(loc.i,1);}
  else if(tool==='mark'){                       // gắn / gỡ element lên thẻ có sẵn
    if(loc.i<0)return;const k=col[loc.i];
    const d=ELEMENTS[brush.element],same=k.element===brush.element&&(!d||!d.param||k[d.param.key]===brushParam());
    if(same||!brush.element)setElement(k,null);else setElement(k,brush.element,brushParam());
  }
  else{
    const dupe=L.cols.some((cl,ci)=>cl.some((x,xi)=>x.icon===brush.icon&&!(ci===c&&xi===loc.i)));
    if(dupe)return toast(`Icon ${brush.icon} đã có trên bàn – mỗi icon chỉ được dùng 1 thẻ`);
    const k={topic:brush.topic,icon:brush.icon};if(brush.element)setElement(k,brush.element,brushParam());if(loc.i>=0)col[loc.i]=k;else if(col.length<capOf(L,c))col.unshift(k);else return;}
  changed();
}
function moveCard(sc,si,tc,td){
  const L=cur(),t=locate(L,tc,td);if(sc===tc&&t.i===si)return;
  if(t.i>=0){const a=L.cols[sc][si];L.cols[sc][si]=L.cols[tc][t.i];L.cols[tc][t.i]=a;}
  else if(sc===tc){L.cols[sc].unshift(L.cols[sc].splice(si,1)[0]);}
  else if(L.cols[tc].length<capOf(L,tc)){L.cols[tc].unshift(L.cols[sc].splice(si,1)[0]);}
  else return;
  changed();
}
