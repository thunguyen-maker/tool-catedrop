/* ================= editor board ================= */
function changed(record=true){syncColsFromEditor();if(record)editRecordChange();markDirty();lastSolve=null;save();if(mode==='edit')renderEditor();renderPalette();renderStats();renderSolve();renderJSON();renderLevels();if($('#levelProgressDialog')?.open){renderLevelProgress();scheduleAnalysis();}}
const hasKey=t=>!!t&&t.key!==undefined&&t.key!==null&&t.key!=='';
function boardTopicIndices(L){
  const out=[],seen=new Set(),ids=Array.isArray(L.boardTopicOrder)?L.boardTopicOrder:[];
  ids.forEach(id=>{const i=L.topics.findIndex(t=>String(t.id)===String(id));if(i>=0&&!seen.has(i)){seen.add(i);out.push(i);}});
  for(let i=0;i<Math.min(TOPIC_ROWS,L.topics.length);i++)if(!seen.has(i))out.push(i);
  return out.slice(0,TOPIC_ROWS);
}
function topicRepresentative(L,t){
  const sample=(L&&L.cols||[]).flat().find(k=>k&&String(k.topic)===String(t.id)&&k.icon);
  const cat=catById(t.id)||catalogLib(t.id);
  return {icon:sample&&sample.icon||cat&&cat.icons[0]||'❓',art:sample&&sample.art||t.art};
}
function topicTileHtml(L,t,cnt){const rep=topicRepresentative(L,t);return (hasKey(t)?`<span class="g-key" title="Chìa ${lockName(t.key)}">${gimg('key','',tint(t.key))}</span>`:'')+`<span class="cnt">${cnt}/${t.required}</span><span class="ico">${iconHtml(rep.icon,rep.art)}</span><span class="nm">${esc(t.name)}</span>`;}
function cardCell(L,c,d,hidden){
  ensureEditorSlots(L);const card=c===TCOL?null:(L.editSlots[c]||[])[d]||null;
  const e=el('div','cell '+(hidden?'hcell ':'')+(card?'card':'empty')+((selectedEditCell&&selectedEditCell.c===c&&selectedEditCell.d===d)||selectedEditCells.has(c+','+d)?' selected':''));
  e.dataset.c=c;e.dataset.d=d;e.dataset.i=d;
  if(card){e.draggable=true;const d=elementOf(card);
    e.innerHTML=`<span class="ic">${iconHtml(card.icon,card.art)}</span>`+(d&&d.overlay&&!hidden?`<span class="g-ov g-${d.id}">${d.overlay(card)}</span>`:'')+`<i class="dot" style="background:${catColor(card.topic)}"></i>`+elementBadgeHtml(card);
    if(d)e.classList.add('el-'+d.id);e.title=card.topic+(d?` · ${d.name}`+(d.param?(d.param.colors?' '+lockName(card.color):' '+card.count):''):'');}
  return e;
}
// Ô trong vùng bài úp của cột giữa: chủ đề đang chờ. Hàng sát dưới = chủ đề #4, lên trên = #5, #6…
function queueCell(L,r,H){
  const q=L.topics.slice(MAX_ACTIVE),k=H-1-r,t=q[k];
  if(!t)return el('div','hgap');
  const rep=topicRepresentative(L,t);
  const e=el('div','cell hcell qtile',`<span>${iconHtml(rep.icon,rep.art)}</span><b>${esc(t.name)}</b><i class="qn">#${MAX_ACTIVE+k+1}</i>`);e.draggable=true;e.dataset.topicIndex=MAX_ACTIVE+k;
  e.title=`Chủ đề #${MAX_ACTIVE+k+1}: ${t.name} (${t.required} thẻ)`;
  if(hasKey(t))e.insertAdjacentHTML('beforeend',`<span class="g-key qk">${gimg('key','',tint(t.key))}</span>`);
  if(r===0&&q.length>H)e.insertAdjacentHTML('beforeend',`<em class="more" title="Còn ${q.length-H} chủ đề nữa trong hàng chờ">+${q.length-H}</em>`);
  return e;
}
/* Dồn thẻ của từng cột xuống phía bàn chơi (giữ nguyên thứ tự), ô trống dồn hết lên trên cùng. Dùng sau khi xóa chủ đề/thẻ. Ctrl+Z hoàn tác được. */
function compactEditSlots(){const L=cur();ensureEditorSlots(L);let moved=0;
  L.editSlots=L.editSlots.map((col,c)=>{if(c===TCOL)return col;const cards=col.filter(Boolean),out=Array(col.length-cards.length).fill(null).concat(cards);if(out.some((x,i)=>x!==col[i]))moved++;return out;});
  if(!moved)return toast('Không có ô trống nào cần dồn');selectedEditCell=null;selectedEditCells.clear();changed();toast('Đã dồn thẻ xuống, không còn ô trống giữa các thẻ');}
function renderEditor(){
  const L=typeof canvasPreviewLevel==='function'?canvasPreviewLevel():cur();editRemember(L);const H=L.hiddenRows;const stage=$('#stage');stage.innerHTML='';
  const wrap=el('div','board edit'+(stackZoom?' stack-zoom':''));
  wrap.append(el('div','hint','Khối xanh = <b>bài úp</b>. Bấm ô để đặt đúng vị trí; kéo thả để đổi chỗ.'));
  const stackTools=el('div','stack-tools');stackTools.innerHTML=`<b>Stack bài úp</b><span class="stack-depth">${H} hàng</span>`;
  const minus=el('button','sm','−'),plus=el('button','sm pri','＋ Thêm hàng'),zoom=el('button','sm','🔍 Phóng to');zoom.title='Phóng to khu vực stack để chỉnh riêng';zoom.onclick=()=>{stackZoom=!stackZoom;renderEditor();};minus.title='Bớt 1 hàng bài úp';plus.title='Thêm 1 hàng bài úp';minus.disabled=H<=0;minus.onclick=()=>{if(L.hiddenRows>0){L.hiddenRows--;changed();}};plus.onclick=()=>{if(L.hiddenRows<80){L.hiddenRows++;changed();}};const pack=el('button','sm','⬇ Sắp xếp lại');pack.title='Dồn các thẻ xuống sát bàn chơi, không để lại ô trống giữa các thẻ (sau khi xóa chủ đề/thẻ)';pack.onclick=compactEditSlots;stackTools.append(minus,plus,pack,zoom);wrap.append(stackTools);
  if(H>0){const hz=el('div','hzone');for(let r=0;r<H;r++)for(let c=0;c<COLS;c++)hz.append(c===TCOL?queueCell(L,r,H):cardCell(L,c,r,true));wrap.append(hz);requestAnimationFrame(()=>{hz.scrollTop=hz.scrollHeight;});}
  const grid=el('div','grid'),boardTopics=boardTopicIndices(L);
  for(let v=0;v<VIS;v++)for(let c=0;c<COLS;c++){
    if(c===TCOL){
      if(v<TOPIC_ROWS){const ti=boardTopics[v],t=ti==null?null:L.topics[ti],tile=el('div','cell tile'+(t?'':' empty'),t?topicTileHtml(L,t,0):'');if(t){tile.draggable=true;tile.dataset.topicIndex=ti;}grid.append(tile);}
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

  wrap.addEventListener('click',e=>{const c=e.target.closest('.cell[data-c]');if(!c)return;const cell={c:+c.dataset.c,d:+c.dataset.d};if(tool==='select'){if(!e.shiftKey)selectedEditCells.clear();selectedEditCells.add(cell.c+','+cell.d);selectedEditCell=cell;renderEditor();}else{selectedEditCell=cell;paint(cell.c,cell.d);}});
  wrap.addEventListener('contextmenu',e=>{const c=e.target.closest('.cell[data-c]');if(!c)return;e.preventDefault();paint(+c.dataset.c,+c.dataset.d,true);});
  wrap.addEventListener('pointerdown',e=>{
    if(tool!=='select'||e.button!==0||e.target.closest('.cell'))return;
    e.preventDefault();const rr=wrap.getBoundingClientRect(),sx=e.clientX-rr.left,sy=e.clientY-rr.top,box=el('div','selection-marquee');box.style.left=sx+'px';box.style.top=sy+'px';wrap.append(box);
    const update=ev=>{const x=Math.min(sx,ev.clientX-rr.left),y=Math.min(sy,ev.clientY-rr.top),w=Math.abs(ev.clientX-rr.left-sx),h=Math.abs(ev.clientY-rr.top-sy);box.style.left=x+'px';box.style.top=y+'px';box.style.width=w+'px';box.style.height=h+'px';selectedEditCells.clear();wrap.querySelectorAll('.cell[data-c]').forEach(cell=>{const r=cell.getBoundingClientRect(),cx=r.left-rr.left,cy=r.top-rr.top;if(cx<x+w&&cx+r.width>x&&cy<y+h&&cy+r.height>y&&+cell.dataset.c!==TCOL)selectedEditCells.add(cell.dataset.c+','+cell.dataset.d);});wrap.querySelectorAll('.cell[data-c]').forEach(cell=>cell.classList.toggle('selected',selectedEditCells.has(cell.dataset.c+','+cell.dataset.d)));};
    const finish=()=>{removeEventListener('pointermove',update);removeEventListener('pointerup',finish);box.remove();};addEventListener('pointermove',update);addEventListener('pointerup',finish);
  });
  wrap.addEventListener('dragstart',e=>{
    const topic=e.target.closest('.cell[data-topic-index]');if(topic){editDragSource='topic:'+topic.dataset.topicIndex;e.dataTransfer.setData('text/plain',editDragSource);e.dataTransfer.effectAllowed='move';return;}
    const c=e.target.closest('.cell[data-c]');if(!c||+c.dataset.i<0){e.preventDefault();return;}editDragSource=`card:${c.dataset.c},${c.dataset.d}`;e.dataTransfer.setData('text/plain',editDragSource);e.dataTransfer.effectAllowed='move';
  });
  let dragHot=null,editDragSource=null;
  const clearDragHot=()=>{if(dragHot){dragHot.classList.remove('swap-hot');dragHot=null;}};
  wrap.addEventListener('dragover',e=>{
    const c=e.target.closest('.cell[data-c]'),topic=e.target.closest('.cell[data-topic-index]'),data=editDragSource||e.dataTransfer.getData('text/plain');
    if(topic&&data.startsWith('topic:')){e.preventDefault();if(dragHot!==topic){clearDragHot();dragHot=topic;dragHot.classList.add('swap-hot');}return;}
    if(!c){clearDragHot();return;}
    e.preventDefault();if(!data.startsWith('card:')){clearDragHot();return;}
    const [sc,sd]=data.slice(5).split(',').map(Number);if(Number.isNaN(sc)){clearDragHot();return;}if(+c.dataset.c===sc&&+c.dataset.d===sd){clearDragHot();return;}
    if(dragHot!==c){clearDragHot();dragHot=c;dragHot.classList.add('swap-hot');}
  });
  wrap.addEventListener('dragend',()=>{clearDragHot();editDragSource=null;});
  wrap.addEventListener('drop',e=>{const topic=e.target.closest('.cell[data-topic-index]'),c=e.target.closest('.cell[data-c]');e.preventDefault();clearDragHot();
    const data=editDragSource||e.dataTransfer.getData('text/plain');if(data.startsWith('topic:')&&topic){const a=+data.slice(6),b=+topic.dataset.topicIndex;if(a!==b){const L=cur();[L.topics[a],L.topics[b]]=[L.topics[b],L.topics[a]];L.boardTopicOrder=null;changed();renderTopics();}return;}
    if(!c||!data.startsWith('card:'))return;const [sc,sd]=data.slice(5).split(',').map(Number);if(Number.isNaN(sc))return;moveCard(sc,sd,+c.dataset.c,+c.dataset.d);});
  stage.append(wrap);
}
function paint(c,d,forceErase){
  selectedEditCell={c,d};const L=cur();ensureEditorSlots(L);if(c===TCOL)return;
  const col=L.editSlots[c];if(d<0||d>=col.length)return;
  if(tool==='erase'||forceErase){if(!col[d])return;col[d]=null;}
  else if(tool==='mark'){
    if(!col[d])return;const k=col[d],ed=ELEMENTS[brush.element],same=k.element===brush.element&&(!ed||!ed.param||k[ed.param.key]===brushParam());
    if(same||!brush.element)setElement(k,null);else setElement(k,brush.element,brushParam());
  }else{
    const dupe=Object.values(L.editSlots).some((cl,ci)=>cl.some((x,xi)=>x&&x.icon===brush.icon&&!(ci===c&&xi===d)));
    if(dupe)return toast(`Icon ${brush.icon} đã có trên bàn – mỗi icon chỉ được dùng 1 thẻ`);
    const k={topic:brush.topic,icon:brush.icon};if(brush.element)setElement(k,brush.element,brushParam());col[d]=k;tool='select';selectedEditCells.clear();selectedEditCells.add(c+','+d);
  }
  changed();
}
function moveCard(sc,sd,tc,td){
  const L=cur();ensureEditorSlots(L);if(sc===TCOL||tc===TCOL)return;
  const a=L.editSlots[sc],b=L.editSlots[tc];if(!a||!b||sd<0||td<0||sd>=a.length||td>=b.length)return;
  if(sc===tc&&sd===td)return;[a[sd],b[td]]=[b[td],a[sd]];changed();
}

function deleteSelectedCard(){const L=cur();ensureEditorSlots(L);const cells=selectedEditCells.size?[...selectedEditCells].map(x=>x.split(',').map(Number)):(selectedEditCell?[selectedEditCell.c,selectedEditCell.d]:null);if(!cells||!cells.length)return toast('Chưa chọn thẻ để xóa');let n=0;cells.forEach(([c,d])=>{if(c!==TCOL&&L.editSlots[c]&&L.editSlots[c][d]){L.editSlots[c][d]=null;n++;}});if(!n)return toast('Ô đang trống');selectedEditCell=null;selectedEditCells.clear();changed();}
