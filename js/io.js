/* ================= import / export ================= */
function exportLevel(L,i){
  return{level:i+1,name:L.name,moves:L.moves,waitSlots:L.waitSlots,adSlots:L.adSlots,
    layout:{columns:COLS,visibleRows:VIS,hiddenRows:L.hiddenRows,topicColumn:TCOL,topicRows:TOPIC_ROWS,cardOrder:'top-to-bottom'},
    topics:L.topics.map(t=>({id:t.id,name:t.name,required:t.required})),
    columns:L.cols.map((cards,c)=>({column:c,faceDown:Math.max(0,cards.length-visOf(c)),cards:cards.map(cardOut)}))};
}
function ensureLib(L){
  const add=(id,icon,name)=>{if(catalogLib(id)){const k=catById(id);if(icon&&!k.icons.includes(icon))k.icons.push(icon);return;}
    let cat=catById(id);const img=icon&&String(icon).startsWith('img:');if(!cat){cat={id,name:name||id,color:randColor(),icons:[]};if(img||/^c\d+$/.test(id))cat.hidden=true;store.lib.push(cat);}
    if(icon&&!cat.icons.includes(icon)&&!(cat.hidden&&cat.icons.length))cat.icons.push(icon);};
  L.topics.forEach(t=>add(t.id,null,t.name));L.cols.flat().forEach(k=>add(k.topic,k.icon));
}
function importLevel(o){
  if(isCatedrop(o))o=catedropToLevel(o);
  if(!o||typeof o!=='object'||!(Array.isArray(o.topics)||Array.isArray(o.columns)))throw new Error('JSON không đúng định dạng level (cần topics/columns hoặc board_top_down)');
  const hid=o.layout&&Number.isInteger(o.layout.hiddenRows)?o.layout.hiddenRows:3;
  const L={name:o.name||('Level '+(o.level||'')),moves:Math.max(1,+o.moves||30),waitSlots:clamp(+o.waitSlots||3,1,5),adSlots:clamp(+o.adSlots||0,0,3),hiddenRows:clamp(hid,0,80),topics:[],cols:Array.from({length:COLS},()=>[])};
  (o.topics||[]).forEach(t=>{if(t&&t.id!=null)L.topics.push({id:String(t.id),name:String(t.name!=null?t.name:t.id),required:Math.max(1,+t.required||1)});});
  (o.columns||[]).forEach((cc,k)=>{const c=Number.isInteger(cc.column)?cc.column:k;if(c<0||c>=COLS)return;
    L.cols[c]=(cc.cards||[]).filter(x=>x&&x.icon!=null).map(cardIn);});
  L.cols.forEach((col,c)=>{const need=col.length-visOf(c);if(need>L.hiddenRows)L.hiddenRows=need;});
  L.hiddenRows=Math.min(L.hiddenRows,80);
  L.cols.forEach((col,c)=>{const cap=capOf(L,c);if(c!==TCOL&&col.length>cap)col.splice(0,col.length-cap);});
  migrateLevel(L);   // cột chủ đề không được có thẻ icon
  ensureLib(L);return L;
}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
function copyText(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(()=>toast('Đã copy JSON'),()=>fallbackCopy(t));fallbackCopy(t);}
function fallbackCopy(t){const x=el('textarea');x.value=t;document.body.append(x);x.select();try{document.execCommand('copy');toast('Đã copy JSON');}catch(e){toast('Không copy được');}x.remove();}
