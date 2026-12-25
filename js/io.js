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
/* LƯU FILE = ghi đè file đang mở của level (có hỏi lại). Level chưa gắn với file nào (ví dụ level có sẵn trong tool) thì cho chọn file 1 lần
 * rồi gắn vào level, các lần bấm sau ghi đè thẳng file đó.
 * XUẤT = mỗi lần đều hỏi chọn nơi lưu: "Xuất level này" chọn tên/vị trí file, "Xuất tất cả" chọn thư mục.
 * Trình duyệt không có File System Access API -> tải file xuống. */
const JSON_TYPES=[{description:'Level JSON',accept:{'application/json':['.json']}}];
async function writeHandle(h,text){
  const perm=h.queryPermission?await h.queryPermission({mode:'readwrite'}):'granted';
  if(perm!=='granted'){const r=await h.requestPermission({mode:'readwrite'});if(r!=='granted')throw new Error('chưa cấp quyền ghi');}
  const w=await h.createWritable();await w.write(text);await w.close();
}
async function saveCurrentFile(){
  const L=cur();let h=levelFileHandles.get(L);const text=catedropText(L,store.cur);
  try{
    if(h){
      if(!confirm(`Ghi đè file "${h.name||'level'}" bằng nội dung level "${L.name}"?\n\nNội dung cũ của file sẽ bị thay thế và không thể hoàn tác.`))return;
    }else{
      if(!window.showSaveFilePicker){toast('Level này chưa có file đang mở. Hãy mở file bằng "Nhập JSON" / "Mở nhanh level" (Chrome/Edge), hoặc dùng "Xuất level này".');return;}
      h=await window.showSaveFilePicker({suggestedName:`level_${String(store.cur+1).padStart(4,'0')}.json`,id:'catedrop-save',types:JSON_TYPES});
      levelFileHandles.set(L,h);   // từ giờ "Lưu file" ghi đè đúng file này
    }
    await writeHandle(h,text);
    markSaved(L);renderLevels();toast(`Đã lưu đè file "${h.name||'level'}"`);
  }catch(err){if(err.name!=='AbortError')toast('Không lưu được file: '+err.message);}
}
const fileExists=async(dir,name)=>{try{await dir.getFileHandle(name);return true;}catch(e){return false;}};
async function writeInto(dir,name,text){const h=await dir.getFileHandle(name,{create:true}),w=await h.createWritable();await w.write(text);await w.close();}
async function exportJson(name,text){
  if(!window.showSaveFilePicker){download(name,text);return true;}
  try{
    const h=await window.showSaveFilePicker({suggestedName:name,id:'catedrop-export',types:JSON_TYPES});   // hộp thoại hệ thống đã hỏi ghi đè nếu file trùng tên
    await writeHandle(h,text);toast(`Đã xuất ${h.name}`);return true;
  }catch(err){if(err.name!=='AbortError')toast('Không xuất được '+name+': '+err.message);return false;}
}
async function exportAllLevels(levels){
  const nameOf=i=>`level_${String(i+1).padStart(4,'0')}.json`,textOf=(t)=>typeof t==='string'?t:JSON.stringify(t,null,1)+'\n';
  if(!window.showDirectoryPicker){levels.forEach((t,i)=>download(nameOf(i),textOf(t)));return true;}
  try{
    const dir=await window.showDirectoryPicker({mode:'readwrite',id:'catedrop-export-all'});
    let exist=0;for(let i=0;i<levels.length;i++)if(await fileExists(dir,nameOf(i)))exist++;
    if(exist&&!confirm(`Thư mục "${dir.name}" đã có ${exist}/${levels.length} file trùng tên (level_XXXX.json).\n\nGhi đè các file đó?`))return false;
    for(let i=0;i<levels.length;i++)await writeInto(dir,nameOf(i),textOf(levels[i]));
    toast(`Đã xuất ${levels.length} level vào thư mục "${dir.name}"`);return true;
  }catch(err){if(err.name!=='AbortError')toast('Không xuất được: '+err.message);return false;}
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
  const L={meta:o.meta,name:o.name||('Level '+(o.level||'')),moves:Math.max(1,+o.moves||30),waitSlots:clamp(+o.waitSlots||3,1,5),adSlots:clamp(+o.adSlots||0,0,3),hiddenRows:clamp(hid,0,80),boardTopicOrder:Array.isArray(o.layout&&o.layout.boardTopicOrder)?o.layout.boardTopicOrder.map(String):null,topics:[],cols:Array.from({length:COLS},()=>[])};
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
