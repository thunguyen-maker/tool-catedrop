/* ================= play mode ================= */
let P=null,uidc=0,adTimer=null;
function startPlay(){
  const L=cur(),total=L.waitSlots+L.adSlots;
  clearInterval(adTimer);
  P={L:clone(L),cols:L.cols.map(col=>col.map(k=>({topic:k.topic,icon:k.icon,element:k.element,revealed:false,uid:++uidc}))),
     slots:Array(total).fill(null),locked:Array.from({length:total},(_,i)=>i>=L.waitSlots),ad:null,
     prog:L.topics.map(()=>0),moves:L.moves,over:null,hist:[],pos:new Map(),prevAct:[],bump:-1,wrongTi:-1,shakeSrc:null,unlocked:-1,revealed:new Set(),topicExtra:0};
  P.pos=posMap();P.prevAct=activeIdx();renderPlay();
}
function posMap(){const m=new Map();P.cols.forEach((col,c)=>{const n=col.length;for(let j=Math.max(0,n-visOf(c));j<n;j++)m.set(col[j].uid,VIS-1-(n-1-j));});return m;}
function activeIdx(){const a=[];P.L.topics.forEach((t,i)=>{if(a.length<MAX_ACTIVE+P.topicExtra&&P.prog[i]<t.required)a.push(i);});return a;}
function queuedCount(act){return P.L.topics.filter((t,i)=>P.prog[i]<t.required&&!act.includes(i)).length;}
function renderPlay(){
  const L=P.L,act=activeIdx(),stage=$('#stage');stage.innerHTML='';
  const ph=el('div','phone');
  const total=P.L.moves,left=Math.max(0,P.moves),ratio=total?left/total:0;
  const lvl=ratio<=0.1?'low':ratio<=0.3?'mid':'';
  ph.innerHTML=`<div class="phead"><b>LEVEL ${store.cur+1}</b>
    <span class="pill ${lvl}${P.moves!==P.prevMoves?' tick':''}">move ${left}</span>
    <div class="mbar ${lvl}" title="Còn ${left} / ${total} lượt"><i style="width:${ratio*100}%"></i></div>
    <div class="mtxt">Đã dùng ${total-left} / ${total}</div></div>`;
  P.prevMoves=P.moves;
  /* thanh bài úp: cột thường = số thẻ úp, cột giữa = số chủ đề đang chờ */
  const sk=el('div','stackrow');
  P.cols.forEach((col,c)=>{const hid=c===TCOL?queuedCount(act):Math.max(0,col.length-visOf(c));
    const b=el('div','stackbar');b.style.visibility=hid?'visible':'hidden';for(let i=0;i<Math.min(hid,6);i++)b.append(el('i'));sk.append(b);});
  ph.append(sk);
  const grid=el('div','pgrid'),newPos=posMap();
  for(let v=0;v<VIS;v++)for(let c=0;c<COLS;c++){
    if(c===TCOL&&v>=TOPIC_ROWS+P.topicExtra){
      /* ô "free" cột giữa: xem quảng cáo để mở thêm 1 chủ đề (không đụng tới ô chờ) */
      const e=el('div','cell free','<span>▶</span>free');e.dataset.ad='topic';grid.append(e);continue;
    }
    if(c===TCOL){
      const ti=act[v];
      if(ti===undefined){grid.append(el('div','cell tile empty'));continue;}
      const t=L.topics[ti],e=el('div','cell tile'+(P.prevAct.includes(ti)?'':' pop')+(P.bump===ti?' bump':'')+(P.wrongTi===ti?' wrong':''),topicTileHtml(L,t,P.prog[ti]));e.dataset.ti=ti;grid.append(e);continue;
    }
    const col=P.cols[c],n=col.length,j=n-1-(VIS-1-v),card=(j>=0&&j<n&&j>=n-visOf(c))?col[j]:null;
    if(!card){grid.append(el('div','cell empty'));continue;}
    const prev=P.pos.get(card.uid),locked=isLocked(card);let cls='cell card'+(locked?' mystery':'');
    const e=el('div','');
    if(!locked){e.dataset.src='board';e.dataset.c=c;e.dataset.j=j;}      // thẻ khóa: không kéo được
    if(prev===undefined){cls+=' fall flip';e.style.setProperty('--fall',1);}
    else if(prev<v){cls+=' fall';e.style.setProperty('--fall',v-prev);}
    if(P.revealed.has(card.uid))cls+=' revealing';
    e.className=cls;e.innerHTML=cardFaceHtml(card);grid.append(e);
  }
  ph.append(grid);
  const foot=el('div','pfoot'),sr=el('div','slotsrow');sr.style.setProperty('--n',P.slots.length);
  P.slots.forEach((k,i)=>{
    if(P.locked[i]){const e=el('div','cell slot locked','<span>▶</span>free');e.dataset.ad=i;sr.append(e);return;}
    const e=el('div','cell slot'+(k?' card':'')+(P.unlocked===i?' pop':''));e.dataset.i=i;
    if(k){e.dataset.src='slot';e.innerHTML=`<span class="ic">${iconHtml(k.icon)}</span>`;}sr.append(e);
  });
  foot.append(sr);ph.append(foot);
  if(P.ad){
    const o=el('div','overlay ad',`📺 Đang xem quảng cáo…<span style="font-size:48px">${P.ad.left}</span><small>(mô phỏng – gắn SDK quảng cáo thật vào hàm startAd)</small>`);
    const b=el('button','','Đóng (không nhận thưởng)');b.onclick=cancelAd;o.append(b);ph.append(o);
  }else if(P.over){
    const o=el('div','overlay');
    o.innerHTML=P.over==='win'?'🎉 Thắng!<small>Còn dư '+Math.max(0,P.moves)+' lượt</small>':P.over==='lose'?'😵 Hết lượt!':'😵 Hết nước đi!<small>Ô chờ đã đầy và không còn thẻ nào xếp được</small>';
    const r=el('div','row');const b1=el('button','pri','Chơi lại'),b2=el('button','','↶ Undo');b1.onclick=startPlay;b2.onclick=undo;r.append(b1,b2);o.append(r);ph.append(o);
  }
  const wrap=el('div');wrap.append(ph);
  const tools=el('div','ptools');const u=el('button','','↶ Undo'),r=el('button','','⟲ Chơi lại');u.onclick=undo;r.onclick=startPlay;tools.append(u,r);wrap.append(tools);
  stage.append(wrap);
  ph.querySelectorAll('[data-ad]').forEach(e=>e.onclick=()=>startAd(e.dataset.ad));
  if(P.shakeSrc){const s=P.shakeSrc,q=s.type==='board'?`[data-src=board][data-c="${s.c}"][data-j="${s.j}"]`:`[data-src=slot][data-i="${s.i}"]`;
    const e=ph.querySelector(q);if(e){e.classList.add('shake');}}
  P.pos=newPos;P.prevAct=act;P.bump=-1;P.wrongTi=-1;P.shakeSrc=null;P.unlocked=-1;P.revealed=new Set();
  bindDrag(ph);
}

/* ---- quảng cáo: mở khóa ô chờ ---- */
function startAd(target){
  if(!P||P.over||P.ad)return;
  const topic=target==='topic',i=topic?-1:+target;
  if(topic?P.topicExtra>=VIS-TOPIC_ROWS:!P.locked[i])return;
  P.ad={i,topic,left:3};renderPlay();
  clearInterval(adTimer);
  adTimer=setInterval(()=>{
    if(!P||!P.ad){clearInterval(adTimer);return;}
    if(--P.ad.left<=0){
      if(P.ad.topic){P.topicExtra++;toast('Đã mở thêm 1 chủ đề');}
      else{P.locked[P.ad.i]=false;P.unlocked=P.ad.i;toast('Đã mở khóa 1 ô chờ');}
      P.ad=null;clearInterval(adTimer);
    }
    renderPlay();
  },1000);
}
function cancelAd(){clearInterval(adTimer);if(P){P.ad=null;renderPlay();}}

function pushHist(){P.hist.push(JSON.stringify({cols:P.cols,slots:P.slots,prog:P.prog,moves:P.moves}));}
function undo(){if(!P||!P.hist.length||P.ad)return;const s=JSON.parse(P.hist.pop());P.cols=s.cols;P.slots=s.slots;P.prog=s.prog;P.moves=s.moves;P.over=null;P.pos=posMap();P.prevAct=activeIdx();renderPlay();}
function cardOf(src){return src.type==='board'?P.cols[src.c][src.j]:P.slots[src.i];}
function canDrop(src,t){
  const card=cardOf(src);if(!card||!t)return false;
  if(t.dataset.ti!==undefined){const tp=P.L.topics[+t.dataset.ti];return !!tp&&tp.id===card.topic;}
  const i=+t.dataset.i;return src.type==='board'&&P.slots[i]===null&&!P.locked[i];
}
function targetAt(x,y){const e=document.elementFromPoint(x,y);return e&&e.closest('.tile[data-ti],.slot[data-i]');}
function bindDrag(root){
  root.querySelectorAll('.cell.card[data-src]').forEach(e=>e.addEventListener('pointerdown',ev=>{
    if(P.over||P.ad||ev.button>0)return;ev.preventDefault();
    const src=e.dataset.src==='board'?{type:'board',c:+e.dataset.c,j:+e.dataset.j}:{type:'slot',i:+e.dataset.i};
    const r=e.getBoundingClientRect(),ox=ev.clientX-r.left,oy=ev.clientY-r.top;
    const g=e.cloneNode(true);g.classList.remove('fall','flip');g.classList.add('ghost');
    g.style.cssText=`width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px;`;document.body.append(g);e.classList.add('lift');
    let hover=null;
    const mv=m=>{g.style.left=(m.clientX-ox)+'px';g.style.top=(m.clientY-oy)+'px';const t=targetAt(m.clientX,m.clientY);
      if(hover&&hover!==t)hover.classList.remove('hot');if(t&&canDrop(src,t))t.classList.add('hot');hover=t;};
    const up=m=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
      g.remove();e.classList.remove('lift');if(hover)hover.classList.remove('hot');
      const t=targetAt(m.clientX,m.clientY);
      if(t&&canDrop(src,t))applyMove(src,t);
      else if(t&&t.dataset.ti!==undefined)applyWrong(src,t);          // thả sai chủ đề -> trừ 1 lượt
      else if(t||Math.hypot(m.clientX-ev.clientX,m.clientY-ev.clientY)>20){e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),300);}};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  }));
}
function applyMove(src,t){
  pushHist();let card;
  const toTopic=t.dataset.ti!==undefined;
  // Element thẻ bí ẩn: kéo đúng 1 thẻ từ bàn vào chủ đề -> mở các thẻ bí ẩn KỀ SÁT nó (tính vị trí trước khi thẻ rơi)
  if(toTopic&&src.type==='board')neighborCells(src.c,src.j,c=>P.cols[c].length).forEach(([c,j])=>{
    const k=P.cols[c][j];const d=elementOf(k);
    if(d&&d.revealOnNeighborScored&&isLocked(k)){k.revealed=true;P.revealed.add(k.uid);}
  });
  if(src.type==='board')card=P.cols[src.c].splice(src.j,1)[0];else{card=P.slots[src.i];P.slots[src.i]=null;}
  if(toTopic){P.prog[+t.dataset.ti]++;P.bump=+t.dataset.ti;}else P.slots[+t.dataset.i]=card;
  P.moves--;checkEnd();renderPlay();
}
function applyWrong(src,t){
  pushHist();P.moves--;P.wrongTi=+t.dataset.ti;P.shakeSrc=src;
  toast('Sai chủ đề! -1 lượt');checkEnd();renderPlay();
}
function hasMove(){
  const act=activeIdx().map(i=>P.L.topics[i].id),free=P.slots.some((k,i)=>k===null&&!P.locked[i]);
  if(P.slots.some(k=>k&&act.includes(k.topic)))return true;
  for(let c=0;c<COLS;c++){const col=P.cols[c];for(let j=Math.max(0,col.length-visOf(c));j<col.length;j++){if(isLocked(col[j]))continue;if(free||act.includes(col[j].topic))return true;}}
  return false;
}
function checkEnd(){
  if(P.L.topics.every((t,i)=>P.prog[i]>=t.required))P.over='win';
  else if(P.moves<=0)P.over='lose';
  else if(!hasMove()&&!P.locked.includes(true))P.over='stuck';   // còn ô khóa thì vẫn có thể xem QC để mở
}
