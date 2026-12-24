/* ================= wiring ================= */
function fullRender(){
  document.body.classList.toggle('playing',mode==='play');
  $('#tabEdit').className=mode==='edit'?'on':'';$('#tabPlay').className=mode==='play'?'on':'';
  renderLevels();renderSettings();renderTopics();renderPalette();renderStats();renderSolve();renderJSON();
  if(mode==='play')startPlay();else renderEditor();
}
$('#tabEdit').onclick=()=>{mode='edit';fullRender();};
$('#tabPlay').onclick=()=>{if(typeof transformState!=='undefined'&&transformState.canvasPreview==='draft'&&transformState.draft){mode='play';$('#tabEdit').className='';$('#tabPlay').className='on';startPlay(transformState.draft);}else{mode='play';fullRender();}};
const drawPanel=$('#drawPanel'),drawDock=$('#canvasDrawDock');if(drawPanel&&drawDock)drawDock.append(drawPanel);
$('#checkToggle').onclick=()=>{const x=$('#canvasCheck');const hidden=x.classList.toggle('is-hidden');$('#checkToggle').textContent=hidden?'☑ Hiện kiểm tra':'☑ Kiểm tra';};
document.querySelectorAll('#panelTabs [data-panel]').forEach(b=>b.onclick=()=>{const p=b.dataset.panel;document.querySelectorAll('#panelTabs [data-panel]').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.right-panel').forEach(x=>x.hidden=x.dataset.panel!==p);});
document.querySelectorAll('.right-panel').forEach(x=>x.hidden=x.dataset.panel!=='edit');
$('#toolBrush').onclick=()=>{tool='brush';renderPalette();};
$('#toolErase').onclick=()=>{tool='erase';renderPalette();};
$('#toolSelect').onclick=()=>{tool='select';renderPalette();};
$('#btnDeleteCard').onclick=deleteSelectedCard;
$('#btnEditUndo').onclick=editUndo;$('#btnEditRedo').onclick=editRedo;
$('#lvAdd').onclick=()=>{const L=newLevel('Level '+(store.levels.length+1));L._isNew=true;store.levels.push(L);store.cur=store.levels.length-1;markDirty(L);lastSolve=null;save();fullRender();};
$('#lvDup').onclick=()=>{const c=clone(cur());c._isNew=true;c.name+=' (copy)';store.levels.splice(store.cur+1,0,c);store.cur++;markDirty(c);lastSolve=null;save();fullRender();};
$('#lvOpen').onclick=importLevelFolder;
$('#btnLevelProgress').onclick=async()=>{const b=$('#btnLevelProgress');if(b)b.disabled=true;$('#levelProgressDialog').showModal();await loadAnalysisDb();renderLevelProgress();scheduleAnalysis();if(b)b.disabled=false;};
$('#levelProgressClose').onclick=()=>$('#levelProgressDialog').close();
$('#btnSaveFile').onclick=saveCurrentFile;
/* Xuất = luôn chọn nơi lưu; "💾 Lưu file" mới là ghi đè file gốc. */
$('#btnExport').onclick=async()=>{const L=cur();if(await exportJson(`level_${String(store.cur+1).padStart(4,'0')}.json`,JSON.stringify(exportLevel(L,store.cur),null,2))){markSaved(L);renderLevels();}};
$('#btnExportAll').onclick=async()=>{const ls=store.levels.slice();if(await exportAllLevels(ls.map(exportLevel))){ls.forEach(markSaved);renderLevels();}};
$('#btnExportDir').onclick=async()=>{if(!window.showDirectoryPicker)return toast('Trình duyệt này không hỗ trợ chọn thư mục – file sẽ được tải xuống.');try{const h=await pickExportDir();toast('Thư mục xuất: '+h.name);}catch(err){if(err.name!=='AbortError')toast('Không chọn được thư mục: '+err.message);}};
/* Mở file bằng File System Access API (Chrome/Edge) để giữ handle -> nút "💾 Lưu file" ghi đè được đúng file đã mở. Trình duyệt khác: dùng ô chọn file thường (không ghi đè được). */
$('#btnImport').onclick=async()=>{
  if(!window.showOpenFilePicker)return $('#file').click();
  try{
    const hs=await window.showOpenFilePicker({multiple:true,id:'catedrop-level-files',types:[{description:'Level JSON',accept:{'application/json':['.json']}}]});
    const fl=[];for(const h of hs){const f=await h.getFile();Object.defineProperty(f,'__levelHandle',{value:h});fl.push(f);}
    importFiles(fl,true);
  }catch(err){if(err.name!=='AbortError')$('#file').click();}
};
$('#file').onchange=e=>{const fl=[...e.target.files];e.target.value='';importFiles(fl,true);};
$('#dir').onchange=e=>{const fl=[...e.target.files];e.target.value='';importFiles(fl,true);};
/* Nhập danh sách file (chọn file lẻ hoặc cả thư mục). File .json không phải level (index.json, card_manifest.json…) bị bỏ qua.
 * Ảnh .png/.webp/.jpg đi kèm (thư mục Art/ của gói) được dùng cho thẻ có trường "art" trùng đường dẫn. */
async function importFiles(fl,replace=true){
  if(!fl.length)return;
  const hasLevelsFolder=fl.some(f=>/(^|\/)Levels\//i.test('/'+filePath(f)));
  const jsons=fl.filter(f=>/\.json$/i.test(f.name)&&(!hasLevelsFolder||/(^|\/)Levels\//i.test('/'+filePath(f)))).sort((x,y)=>filePath(x).localeCompare(filePath(y),undefined,{numeric:true}));
  const imgs=new Map();   // mọi đuôi đường dẫn (theo ranh giới thư mục) -> File
  fl.filter(f=>/\.(png|webp|jpe?g)$/i.test(f.name)&&/(^|\/)Art\//i.test('/'+filePath(f))).forEach(f=>{const s=filePath(f).split('/');for(let i=0;i<s.length;i++)imgs.set(s.slice(i).join('/').toLowerCase(),f);});
  const arr=[],bad=[];
  for(const f of jsons){
    try{const d=JSON.parse(await f.text());const part=Array.isArray(d)?d:Array.isArray(d.levels)?d.levels:[d];
      part.forEach(x=>{if(x&&(isCatedrop(x)||Array.isArray(x.topics)||Array.isArray(x.columns)))arr.push({data:x,handle:part.length===1?f.__levelHandle:null});});}
    catch(err){bad.push(f.name);}
  }
  if(!arr.length)return toast(jsons.length?'Không thấy level nào trong các file đã chọn':'Không có file .json nào trong lựa chọn');
  let art=0;
  arr.forEach(({data:x})=>{if(!isCatedrop(x))return;
    [...x.board_top_down.flat(),...x.reserve_columns.flat()].forEach(c=>{
      if(c&&c.type==='card'&&c.art){const key=c.category+'/'+c.variant,f=imgs.get(String(c.art).toLowerCase());
        if(f&&!PACK_ART[key]){PACK_ART[key]=URL.createObjectURL(f);art++;}}});});
  if(art&&typeof invalidateTransformCaches==='function')invalidateTransformCaches();
  try{
    const parsed=arr.map(({data,handle})=>({level:importLevel(data),handle}));
    if(replace){store.levels=[];store.cur=0;levelFileHandles=new WeakMap();}
    const first=store.levels.length;
    parsed.forEach(({level,handle})=>{store.levels.push(level);if(handle)levelFileHandles.set(level,handle);});
    store.cur=first;lastSolve=null;save();fullRender();if($('#levelProgressDialog')?.open){renderLevelProgress();scheduleAnalysis();}
    toast(`Đã nhập ${parsed.length} level · đã xóa danh sách cũ`+(art?` · ${art} ảnh từ thư mục Art`:'')+(bad.length?` · ${bad.length} file lỗi`:''));
  }catch(err){toast('Lỗi nhập: '+err.message);}
}
$('#jsonApply').onclick=()=>{try{const d=JSON.parse($('#json').value);const L=importLevel(Array.isArray(d)?d[0]:Array.isArray(d.levels)?d.levels[0]:d);store.levels[store.cur]=L;markDirty(L);lastSolve=null;save();$('#json').blur();fullRender();toast('Đã áp dụng JSON');}catch(err){toast('JSON lỗi: '+err.message);}};
$('#jsonCopy').onclick=()=>copyText($('#json').value);
$('#json').onblur=renderJSON;
$('#btnGen').onclick=()=>{
  const L=cur(),btn=$('#btnGen');btn.disabled=true;btn.textContent='⏳ Đang tạo…';
  setTimeout(()=>{
    const r=generateLevel(L,$('#genDiff').value,+$('#genMystery').value||0);btn.disabled=false;btn.textContent='🎲 Tạo ngẫu nhiên (đảm bảo giải được)';
    if(r.error)return toast(r.error);
    L.cols=r.cols;
    if(r.solve&&$('#genMoves').checked)L.moves=r.solve.minMoves+(+$('#genSlack').value||0);
    changed();lastSolve=r.solve;renderSettings();renderSolve();
    toast(r.solve?`Tạo xong (${r.tries} lần thử) · tối thiểu ${r.solve.minMoves} lượt`:'Không tìm được bố cục giải được – hãy thử lại hoặc giảm độ khó');
  },30);
};
$('#btnShuffle').onclick=()=>{const L=cur();const lens=L.cols.map(c=>c.length);const all=shuffle(L.cols.flat());let p=0;L.cols=lens.map(n=>{const a=all.slice(p,p+n);p+=n;return a;});changed();};
$('#btnClear').onclick=()=>{if(!confirm('Xóa toàn bộ thẻ trên bàn?'))return;cur().cols=[[],[],[],[],[]];changed();};

load();bindSettings();fullRender();loadExportDir();loadAnalysisDb().then(()=>{renderLevels();if(mode==='edit')renderSolve();});if(loadNote)setTimeout(()=>toast(loadNote),300);

window.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  if(ctrl&&k==='z'){e.preventDefault();e.shiftKey?editRedo():editUndo();}
  else if(ctrl&&k==='y'){e.preventDefault();editRedo();}
  else if((e.key==='Delete'||e.key==='Backspace')&&mode==='edit'){e.preventDefault();deleteSelectedCard();}
});
