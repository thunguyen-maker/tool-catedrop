/* ================= import / export ================= */
// Trình duyệt không được phép tự ý ghi vào một thư mục trên máy người dùng.
// Sau khi người dùng chọn thư mục Levels một lần, File System Access API cho
// phép editor đọc/ghi các file level trực tiếp vào thư mục đó.
let levelsDirHandle=null;
let levelFileHandles=new WeakMap();
const filePath=f=>f.__levelPath||f.webkitRelativePath||f.name;

async function importLevelFolder(){
  if(!window.showDirectoryPicker){
    $('#dir').click();
    return;
  }
  try{
    const root=await window.showDirectoryPicker({mode:'readwrite',id:'catedrop-levels'});
    // Có thể chọn thẳng Levels hoặc chọn thư mục dự án chứa cả Levels và Art.
    try{levelsDirHandle=await root.getDirectoryHandle('Levels');}
    catch(e){try{levelsDirHandle=await root.getDirectoryHandle('levels');}catch(e2){levelsDirHandle=root;}}
    await importFiles(await readDirectoryFiles(root),true);
    updateLevelsButton();
  }catch(err){
    if(err.name!=='AbortError')toast('Không mở được thư mục Levels: '+err.message);
  }
}
function updateLevelsButton(){
  const b=$('#lvOpen');if(b)b.textContent=levelsDirHandle?'📁 Levels ✓':'📁 Mở nhanh level';
}
async function readDirectoryFiles(handle,path=''){
  const out=[];
  for await(const [name,entry] of handle.entries()){
    const p=path?path+'/'+name:name;
    if(entry.kind==='file'){
      const f=await entry.getFile();Object.defineProperties(f,{__levelPath:{value:p},__levelHandle:{value:entry}});out.push(f);
    }else if(entry.kind==='directory')out.push(...await readDirectoryFiles(entry,p));
  }
  return out;
}
async function writeLevelsFile(name,text){
  if(!levelsDirHandle)return false;
  try{
    const perm=await levelsDirHandle.queryPermission({mode:'readwrite'});
    if(perm!=='granted'){
      const requested=await levelsDirHandle.requestPermission({mode:'readwrite'});
      if(requested!=='granted')throw new Error('chưa cấp quyền ghi');
    }
    const h=await levelsDirHandle.getFileHandle(name,{create:true});
    const w=await h.createWritable();await w.write(text);await w.close();
    return true;
  }catch(err){toast('Không ghi được '+name+': '+err.message);return false;}
}
async function saveCurrentFile(){
  const L=cur(),h=levelFileHandles.get(L);
  if(!h){toast('Level này chưa có file gốc để ghi đè. Hãy mở file bằng "Nhập JSON" / "Mở nhanh level" (Chrome/Edge) hoặc dùng Xuất level này.');return;}
  if(!confirm(`Ghi đè file "${h.name||'level'}" bằng nội dung level "${L.name}"?\n\nNội dung cũ của file sẽ bị thay thế và không thể hoàn tác.`))return;
  try{
    const perm=h.queryPermission?await h.queryPermission({mode:'readwrite'}):'granted';
    if(perm!=='granted'){
      const requested=await h.requestPermission({mode:'readwrite'});
      if(requested!=='granted')throw new Error('chưa cấp quyền ghi');
    }
    const w=await h.createWritable();await w.write(JSON.stringify(exportLevel(L,store.cur),null,2));await w.close();
    markSaved(L);renderLevels();toast('Đã lưu đè file gốc của level');
  }catch(err){toast('Không lưu được file: '+err.message);}
}
async function exportJson(name,text){
  if(await writeLevelsFile(name,text)){toast('Đã xuất '+name+' vào thư mục Levels');return;}
  download(name,text);
}
function exportLevel(L,i){
  return{schema:'card-sort-level/1',level:i+1,name:L.name,moves:L.moves,waitSlots:L.waitSlots,adSlots:L.adSlots,
    layout:{columns:COLS,visibleRows:VIS,hiddenRows:L.hiddenRows,topicColumn:TCOL,topicRows:TOPIC_ROWS,cardOrder:'top-to-bottom',boardTopicOrder:L.boardTopicOrder||null},
    topics:L.topics.map(t=>{const o={id:t.id,name:t.name,required:t.required};if(t.art)o.art=t.art;if(hasKey(t))o.key=lockIdx(t.key);return o;}),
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
  const L={name:o.name||('Level '+(o.level||'')),moves:Math.max(1,+o.moves||30),waitSlots:clamp(+o.waitSlots||3,1,5),adSlots:clamp(+o.adSlots||0,0,3),hiddenRows:clamp(hid,0,80),boardTopicOrder:Array.isArray(o.layout&&o.layout.boardTopicOrder)?o.layout.boardTopicOrder.map(String):null,topics:[],cols:Array.from({length:COLS},()=>[])};
  (o.topics||[]).forEach(t=>{if(t&&t.id!=null){const x={id:String(t.id),name:String(t.name!=null?t.name:t.id),required:Math.max(1,+t.required||1)};if(t.art)x.art=t.art;
    if(t.key!==undefined&&t.key!==null&&t.key!=='')x.key=lockIdx(+t.key);L.topics.push(x);}});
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
