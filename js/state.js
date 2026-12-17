/* ================= state ================= */
const LS='cardsort-level-tool-v1';
let store={levels:[],cur:0,lib:[],art:{}};
let mode='edit', tool='brush', brush={topic:'c1009',icon:'img:1009/0'}, lastSolve=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
const cur=()=>store.levels[store.cur];
const catById=id=>store.lib.find(c=>c.id===id);
const catColor=id=>(catById(id)||{color:'#888'}).color;
const clone=o=>JSON.parse(JSON.stringify(o));
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600);}
function randColor(){return `hsl(${Math.floor(Math.random()*360)} 60% 50%)`;}
function splitEmoji(s){s=s.trim();if(!s)return[];if(window.Intl&&Intl.Segmenter)return[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(x=>x.segment).filter(x=>x.trim());return Array.from(s).filter(x=>x.trim());}

function newLevel(name){return{name:name||'Level',moves:40,waitSlots:3,adSlots:2,hiddenRows:3,
  topics:[{id:'c1009',name:'Flower',required:6},{id:'c195',name:'Babies',required:4},{id:'c413',name:'Baby Items',required:6}],
  cols:[[],[],[],[],[]]};}
function save(){try{localStorage.setItem(LS,JSON.stringify(store));}catch(e){}}
// Dữ liệu cũ có thể còn thẻ trong cột chủ đề -> chuyển sang các cột khác còn chỗ.
function migrateLevel(L){
  if(L.adSlots===undefined)L.adSlots=2;
  const moved=L.cols[TCOL].splice(0);
  moved.forEach(k=>{const c=[0,1,3,4].filter(c=>L.cols[c].length<capOf(L,c)).sort((a,b)=>L.cols[a].length-L.cols[b].length)[0];if(c!==undefined)L.cols[c].unshift(k);});
}
function load(){
  try{const s=JSON.parse(localStorage.getItem(LS));
    const isCat=id=>/^c-?\d+$/.test(String(id));
    // dữ liệu cũ toàn chủ đề emoji tự tạo -> bỏ, bắt đầu lại với chủ đề Catedrop
    const old=s&&s.levels&&s.levels.length&&s.levels.every(L=>L.topics.length&&!L.topics.some(t=>isCat(t.id)));
    if(s&&s.levels&&s.levels.length&&s.lib&&!old){store=s;store.art=store.art||{};store.cur=clamp(store.cur|0,0,s.levels.length-1);store.levels.forEach(migrateLevel);
      const used=new Set();store.levels.forEach(L=>{L.topics.forEach(t=>used.add(t.id));L.cols.flat().forEach(k=>used.add(k.topic));});
      store.lib=store.lib.filter(c=>c.custom||isCat(c.id)||used.has(c.id));return;}}catch(e){}
  store={levels:[],cur:0,lib:clone(DEFAULT_LIB),art:{}};
  const L=newLevel('Level 1');L.topics.forEach(t=>catalogLib(t.id));
  store.levels.push(L);
  const r=generateLevel(L,'normal');if(!r.error){L.cols=r.cols;if(r.solve)L.moves=r.solve.minMoves+6;}
}


/* ================= helpers ================= */
function locate(L,c,d){const R=capOf(L,c),n=L.cols[c].length,i=d-(R-n);return{i:(i>=0&&i<n)?i:-1};}
function counts(L){const m={};L.cols.flat().forEach(k=>m[k.topic]=(m[k.topic]||0)+1);return m;}
