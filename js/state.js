/* ================= state ================= */
/* Khóa lưu mới (v2). Khóa cũ v1 có thể còn dữ liệu từ bản prototype / bản chuyển đổi cũ (thẻ là emoji) – nhất là khi mở index.html
 * trực tiếp (file://): mọi trang file:// dùng chung 1 localStorage. Dữ liệu v1 chỉ được dùng lại nếu thẻ Catedrop là ảnh thật; không bị xóa. */
const LS='catedrop-level-tool-v2', LS_OLD='cardsort-level-tool-v1';
let loadNote='';
let store={levels:[],cur:0,lib:[]};
let emptyLevel=null;
let dirtyLevels=new WeakSet();
const editLast=new WeakMap(),editUndoStack=new WeakMap(),editRedoStack=new WeakMap();
let selectedEditCell=null;
let stackZoom=false;
let selectedEditCells=new Set();
let mode='edit', tool='select', brush={topic:'c1009',icon:'img:1009/0'}, lastSolve=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
const cur=()=>store.levels[store.cur]||(emptyLevel||(emptyLevel=newLevel('Chưa mở level')));
const catById=id=>store.lib.find(c=>c.id===id);
const catColor=id=>(catById(id)||{color:'#888'}).color;
function usedPaletteIds(){const ids=new Set();store.levels.forEach(L=>{L.topics.forEach(t=>ids.add(String(t.id)));L.cols.flat().forEach(k=>ids.add(String(k.topic)));});return ids;}
function usedPaletteIcons(id){const out=new Set();store.levels.forEach(L=>L.cols.flat().forEach(k=>{if(String(k.topic)===String(id)&&k.icon)out.add(String(k.icon));}));return out;}
/* Ảnh dùng được trong bảng vẽ = ảnh có file trong Art (art-manifest.js / thư mục Art đã mở) hoặc đang được level nào đó dùng.
 * Nhờ vậy chủ đề mới (thêm bằng tools/build_art_manifest.js) tìm được và có đủ icon để vẽ, không cần level nào dùng nó trước. */
const hasArt=ic=>{const s=String(ic);if(!s.startsWith('img:'))return false;const k=s.slice(4);return !!(PACK_ART[k]||(typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[k]));};
function paletteIcons(cat){if(!cat)return[];const used=usedPaletteIcons(cat.id);return cat.icons.filter(ic=>used.has(ic)||hasArt(ic));}
function availablePaletteCatalog(){const ids=usedPaletteIds();return (typeof CATALOG==='undefined'?[]:CATALOG).filter(c=>ids.has('c'+c[0])||c[2].some(v=>hasArt('img:'+c[0]+'/'+v)));}
const clone=o=>JSON.parse(JSON.stringify(o));
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600);}
function randColor(){return `hsl(${Math.floor(Math.random()*360)} 60% 50%)`;}
function splitEmoji(s){s=s.trim();if(!s)return[];if(window.Intl&&Intl.Segmenter)return[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(x=>x.segment).filter(x=>x.trim());return Array.from(s).filter(x=>x.trim());}

function newLevel(name){return{name:name||'Level',moves:40,waitSlots:3,adSlots:2,hiddenRows:3,
  topics:[{id:'c1009',name:'Flower',required:6},{id:'c195',name:'Babies',required:4},{id:'c413',name:'Baby Items',required:6}],
  cols:[[],[],[],[],[]]};}
// localStorage chỉ chứa ~5 MB: nếu ghi lỗi (thường do quá nhiều level) thì báo ra thay vì im lặng mất dữ liệu khi tải lại trang
let saveWarned=false;
function ensureEditorSlots(L){
  if(!L||!Array.isArray(L.cols))return;
  const ok=Array.isArray(L.editSlots)&&L.editSlots.length===COLS&&L.editSlots.every((a,c)=>Array.isArray(a)&&a.length===capOf(L,c));
  if(ok)return L.editSlots;
  if(Array.isArray(L.editSlots)&&L.editSlots.length===COLS){
    L.editSlots=L.editSlots.map((old,c)=>{const cap=capOf(L,c);if(old.length<cap)return Array(cap-old.length).fill(null).concat(old);return old.slice(old.length-cap);});
    return L.editSlots;
  }
  L.editSlots=Array.from({length:COLS},(_,c)=>{
    const cap=capOf(L,c),out=Array(cap).fill(null),src=(L.cols[c]||[]).filter(Boolean),start=Math.max(0,cap-src.length);
    src.slice(-cap).forEach((card,i)=>{out[start+i]=card;});return out;
  });
  return L.editSlots;
}
function syncColsFromEditor(L=cur()){
  if(!L)return;ensureEditorSlots(L);L.cols=L.editSlots.map(a=>a.filter(Boolean));
}

function editSnapshot(L=cur()){if(!L)return '';return JSON.stringify({name:L.name,moves:L.moves,waitSlots:L.waitSlots,adSlots:L.adSlots,hiddenRows:L.hiddenRows,topics:L.topics,cols:L.cols,editSlots:L.editSlots||null});}
function editRemember(L=cur()){if(L&&!editLast.has(L))editLast.set(L,editSnapshot(L));}
function editRecordChange(L=cur()){if(!L)return;editRemember(L);const now=editSnapshot(L),old=editLast.get(L);if(old!==now){const a=editUndoStack.get(L)||[];a.push(old);if(a.length>100)a.shift();editUndoStack.set(L,a);editRedoStack.set(L,[]);editLast.set(L,now);}}
function editRestore(L,text){const x=JSON.parse(text);L.name=x.name;L.moves=x.moves;L.waitSlots=x.waitSlots;L.adSlots=x.adSlots;L.hiddenRows=x.hiddenRows;L.topics=x.topics;L.cols=x.cols;L.editSlots=x.editSlots||null;ensureEditorSlots(L);}
function editUndo(){const L=cur(),a=editUndoStack.get(L)||[];if(!a.length)return;const now=editSnapshot(L),prev=a.pop();(editRedoStack.get(L)||[]).push(now);editRestore(L,prev);editLast.set(L,editSnapshot(L));selectedEditCell=null;changed(false);}
function editRedo(){const L=cur(),a=editRedoStack.get(L)||[];if(!a.length)return;const now=editSnapshot(L),next=a.pop();(editUndoStack.get(L)||[]).push(now);editRestore(L,next);editLast.set(L,editSnapshot(L));selectedEditCell=null;changed(false);}

function markDirty(L=cur()){if(L&&store.levels.includes(L)){dirtyLevels.add(L);invalidateAnalysis(L);}}
function markSaved(L){if(L&&store.levels.includes(L))dirtyLevels.delete(L);}
function isDirty(L){return !!(L&&dirtyLevels.has(L));}
function save(){try{localStorage.setItem(LS,JSON.stringify(store));saveWarned=false;}
  catch(e){console.warn('save',e);saveWarned=true;}}
// Dữ liệu cũ có thể còn thẻ trong cột chủ đề -> chuyển sang các cột khác còn chỗ.
function migrateLevel(L){
  if(L.adSlots===undefined)L.adSlots=2;
  const moved=L.cols[TCOL].splice(0);
  moved.forEach(k=>{const c=[0,1,3,4].filter(c=>L.cols[c].length<capOf(L,c)).sort((a,b)=>L.cols[a].length-L.cols[b].length)[0];if(c!==undefined)L.cols[c].unshift(k);});
}
const isCatId=id=>/^c-?\d+$/.test(String(id));
// dữ liệu dùng được: có level, có lib, không phải toàn chủ đề emoji, và mọi thẻ thuộc nhóm Catedrop đều là ảnh ("img:...")
function usableStore(s){
  if(!(s&&Array.isArray(s.levels)&&s.levels.length&&s.lib))return false;
  if(s.levels.every(L=>L.topics.length&&!L.topics.some(t=>isCatId(t.id))))return false;
  return s.levels.every(L=>(L.cols||[]).flat().every(k=>!isCatId(k.topic)||String(k.icon).startsWith('img:')));
}
function readLS(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}
function load(){
  // Mặc định mở bộ Levels đi kèm project; không dùng bản nháp localStorage.
  store={levels:[],cur:0,lib:clone(DEFAULT_LIB)};emptyLevel=null;loadNote='';
  if(typeof DEFAULT_LEVELS!=='undefined'&&DEFAULT_LEVELS.length){
    try{store.levels=DEFAULT_LEVELS.map(importLevel);store.cur=0;levelFileHandles=new WeakMap();}
    catch(e){console.warn('default levels',e);store.levels=[];}
  }
}


/* ================= helpers ================= */
function locate(L,c,d){const R=capOf(L,c),n=L.cols[c].length,i=d-(R-n);return{i:(i>=0&&i<n)?i:-1};}
function counts(L){const m={};L.cols.flat().forEach(k=>m[k.topic]=(m[k.topic]||0)+1);return m;}
