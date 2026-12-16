/* ================= state ================= */
const LS='cardsort-level-tool-v1';
let store={levels:[],cur:0,lib:[]};
let mode='edit', tool='brush', brush={topic:'flower',icon:'🌸'}, lastSolve=null;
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
  topics:[{id:'flower',name:'Flower',required:6},{id:'babies',name:'Babies',required:4},{id:'vegetable',name:'Vegetable',required:4}],
  cols:[[],[],[],[],[]]};}
function save(){try{localStorage.setItem(LS,JSON.stringify(store));}catch(e){}}
// Dữ liệu cũ có thể còn thẻ trong cột chủ đề -> chuyển sang các cột khác còn chỗ.
function migrateLevel(L){
  if(L.adSlots===undefined)L.adSlots=2;
  const moved=L.cols[TCOL].splice(0);
  moved.forEach(k=>{const c=[0,1,3,4].filter(c=>L.cols[c].length<capOf(L,c)).sort((a,b)=>L.cols[a].length-L.cols[b].length)[0];if(c!==undefined)L.cols[c].unshift(k);});
}
function load(){
  try{const s=JSON.parse(localStorage.getItem(LS));if(s&&s.levels&&s.levels.length&&s.lib){store=s;store.cur=clamp(store.cur|0,0,s.levels.length-1);store.levels.forEach(migrateLevel);return;}}catch(e){}
  store={levels:[],cur:0,lib:clone(DEFAULT_LIB)};
  const L=newLevel('Level 1');L.topics.push({id:'baby_items',name:'Baby items',required:6});
  store.levels.push(L);
  const r=generateLevel(L,'normal');if(!r.error){L.cols=r.cols;if(r.solve)L.moves=r.solve.minMoves+6;}
}


/* ================= helpers ================= */
function locate(L,c,d){const R=capOf(L,c),n=L.cols[c].length,i=d-(R-n);return{i:(i>=0&&i<n)?i:-1};}
function counts(L){const m={};L.cols.flat().forEach(k=>m[k.topic]=(m[k.topic]||0)+1);return m;}
