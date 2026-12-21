/* ================= play mode ================= */
let P=null,uidc=0,adTimer=null,botTimer=null;
function startPlay(levelOverride){
  const L=levelOverride||cur(),total=L.waitSlots+L.adSlots;
  clearInterval(adTimer);clearTimeout(botTimer);
  P={L:clone(L),previewDraft:!!levelOverride,cols:L.cols.map(col=>col.map(k=>{const o=Object.assign({},k,{revealed:false,uid:++uidc});if(k.element==='ice')o.n=iceLeft(k);if(k.element==='lock')o.open=false;return o;})),
     slots:Array(total).fill(null),locked:Array.from({length:total},(_,i)=>i>=L.waitSlots),ad:null,
     prog:L.topics.map(()=>0),moves:L.moves,over:null,hist:[],pos:new Map(),prevAct:[],bump:-1,wrongTi:-1,shakeSrc:null,unlocked:-1,revealed:new Set(),topicExtra:0,activeOrder:boardTopicIndices(L),nextTopic:Math.min(MAX_ACTIVE,L.topics.length),
     iceTick:new Set(),iceBreak:new Set(),unlockFx:[],keyFrom:null,swapMode:false,botActive:false};
  document.body.classList.toggle('playing',true);
  document.body.classList.toggle('preview-playing',P.previewDraft);
  if(P.previewDraft){renderStats(P.L);const solveBox=$('#solveBox');if(solveBox)solveBox.innerHTML='<div class="muted">Đang chơi bản nháp – kiểm tra đang dùng dữ liệu bản nháp.</div>';}
  P.pos=posMap();P.prevAct=activeIdx();renderPlay();
}
function posMap(){const m=new Map();P.cols.forEach((col,c)=>{const n=col.length;for(let j=Math.max(0,n-visOf(c));j<n;j++)m.set(col[j].uid,VIS-1-(n-1-j));});return m;}
function activeIdx(){const limit=MAX_ACTIVE+P.topicExtra;return P.activeOrder.filter(i=>P.L.topics[i]&&P.prog[i]<P.L.topics[i].required).slice(0,limit);}
function fillActiveFromQueue(){const limit=MAX_ACTIVE+P.topicExtra;while(P.activeOrder.length<limit&&P.nextTopic<P.L.topics.length){P.activeOrder.unshift(P.nextTopic++);}}
function advanceCompletedTopic(ti){const at=P.activeOrder.indexOf(ti);if(at>=0)P.activeOrder.splice(at,1);fillActiveFromQueue();}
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
    const b=el('div','stackbar');b.style.visibility=hid?'visible':'hidden';if(c!==TCOL&&hid){b.dataset.swapC=c;b.title='Kéo thẻ trên board lên đây để swap với thẻ dưới cùng của cột';}b.append(el('b','stackcount',String(hid)));for(let i=0;i<Math.min(hid,6);i++)b.append(el('i'));sk.append(b);});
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
      const t=L.topics[ti],oldV=P.prevAct.indexOf(ti),shift=oldV<0?1:v-oldV,isMoving=P.prevAct.length&&shift>0,e=el('div','cell tile'+(isMoving?' topic-enter':'')+(P.bump===ti?' bump':'')+(P.wrongTi===ti?' wrong':''),topicTileHtml(L,t,P.prog[ti]));
      if(isMoving){const root=getComputedStyle(document.documentElement),ch=parseFloat(root.getPropertyValue('--ch'))||92,gap=parseFloat(root.getPropertyValue('--gap'))||8;e.style.setProperty('--topic-dy',`${-shift*(ch+gap)}px`);}
      e.dataset.ti=ti;grid.append(e);continue;
    }
    const col=P.cols[c],n=col.length,j=n-1-(VIS-1-v),card=(j>=0&&j<n&&j>=n-visOf(c))?col[j]:null;
    if(!card){grid.append(el('div','cell empty'));continue;}
    const prev=P.pos.get(card.uid),locked=isLocked(card),fxU=P.unlockFx.some(f=>f.uid===card.uid);
    let cls='cell card'+(locked?(card.element==='mystery'?' mystery':' gl'):'');
    const e=el('div','');e.dataset.uid=card.uid;
    if(!locked){e.dataset.src='board';e.dataset.c=c;e.dataset.j=j;}      // thẻ khóa: không kéo được
    if(prev===undefined){cls+=' fall flip';e.style.setProperty('--fall',1);}
    else if(prev<v){cls+=' fall';e.style.setProperty('--fall',v-prev);}
    if(P.revealed.has(card.uid))cls+=' revealing';
    if(P.iceTick.has(card.uid))cls+=' g-tick';
    let face=cardFaceHtml(fxU?Object.assign({},card,{open:false}):card);   // ổ vừa mở: vẽ còn khóa, anim chìa bay tới rồi mới mở
    if(P.iceBreak.has(card.uid))face+=`<span class="g-ov g-ice g-break">${gimg('ice','g-ice')}${[1,2,3,4].map(i=>gimg('ice_shard_'+i,'g-shard s'+i)).join('')}</span>`;
    e.className=cls;e.innerHTML=face;grid.append(e);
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
    const r=el('div','row');const b1=el('button','pri','Chơi lại'),b2=el('button','','↶ Undo');b1.onclick=()=>startPlay(P.previewDraft?P.L:null);b2.onclick=undo;r.append(b1,b2);o.append(r);ph.append(o);
  }
  const wrap=el('div');wrap.append(ph);
  const tools=el('div','ptools');const u=el('button','','↶ Undo'),r=el('button','','⟲ Chơi lại'),sw=el('button',P.swapMode?'pri':'','↔ Swap'),bot=el('button',P.botActive?'pri':'','🤖 Bot tự chơi');u.onclick=undo;r.onclick=()=>startPlay(P.previewDraft?P.L:null);sw.title='Bật Swap, sau đó bấm một thẻ đang hiện trên board để đổi với thẻ dưới cùng của cột úp cùng cột';sw.onclick=()=>{P.swapMode=!P.swapMode;renderPlay();};bot.title='Bot tự chọn và thực hiện các nước đi hợp lệ';bot.onclick=toggleBot;tools.append(u,r,sw,bot);
  if(P.previewDraft){const back=el('button','','↩ Về bản nháp');back.title='Quay lại bản nháp để chỉnh sửa trước khi áp dụng';back.onclick=returnToTransformDraft;tools.append(back);}wrap.append(tools);
  stage.append(wrap);
  ph.querySelectorAll('[data-ad]').forEach(e=>e.onclick=()=>startAd(e.dataset.ad));
  if(P.shakeSrc){const s=P.shakeSrc,q=s.type==='board'?`[data-src=board][data-c="${s.c}"][data-j="${s.j}"]`:`[data-src=slot][data-i="${s.i}"]`;
    const e=ph.querySelector(q);if(e){e.classList.add('shake');}}
  P.pos=newPos;P.prevAct=act;P.bump=-1;P.wrongTi=-1;P.shakeSrc=null;P.unlocked=-1;P.revealed=new Set();
  const ufx=P.unlockFx,kf=P.keyFrom;P.unlockFx=[];P.keyFrom=null;P.iceTick=new Set();P.iceBreak=new Set();
  bindDrag(ph);
  playUnlockFx(ph,ufx,kf);
}

function botSources(){
  const out=[];
  for(let c=0;c<COLS;c++)if(c!==TCOL){const col=P.cols[c],n=col.length;for(let j=Math.max(0,n-visOf(c));j<n;j++)if(!isLocked(col[j]))out.push({type:'board',c,j});}
  for(let i=0;i<P.slots.length;i++)if(P.slots[i])out.push({type:'slot',i});
  return out;
}
function botTryMove(){
  if(!P||P.over||P.ad)return false;
  const root=$('#stage'),act=activeIdx(),sources=botSources();
  // Ưu tiên đưa thẻ đang hiện vào đúng category, giống người chơi tối ưu cơ bản.
  for(const src of sources){
    const card=cardOf(src);if(!card)continue;
    for(const ti of act){if(card.topic!==P.L.topics[ti].id)continue;const t=root.querySelector(`.tile[data-ti="${ti}"]`);if(t&&canDrop(src,t)){applyMove(src,t);return true;}}
  }
  // Sau đó đưa thẻ vào ô chờ trống.
  for(const src of sources){if(src.type!=='board')continue;for(let i=0;i<P.slots.length;i++){const t=root.querySelector(`.slot[data-i="${i}"]`);if(t&&canDrop(src,t)){applyMove(src,t);return true;}}}
  // Cuối cùng thử swap một thẻ board với stack cùng cột nếu cần mở đường.
  for(const src of sources)if(src.type==='board'){const col=P.cols[src.c],hidden=Math.max(0,col.length-visOf(src.c));if(hidden>0){swapBoardCard(src.c,src.j);return true;}}
  return false;
}
function botStep(){
  if(!P||!P.botActive){return;}
  if(P.over||P.ad){P.botActive=false;renderPlay();return;}
  if(!botTryMove()){P.botActive=false;renderPlay();return;}
  botTimer=setTimeout(botStep,520);
}
function toggleBot(){
  if(!P)return;
  P.botActive=!P.botActive;clearTimeout(botTimer);renderPlay();
  if(P.botActive)botTimer=setTimeout(botStep,260);
}

/* ---- Gimmick: Băng (Ice) + Khóa/Chìa (Lock & Key) ---- */
// Mở mọi ổ cùng màu (cả thẻ còn úp); thẻ đang hiện trên bàn thì chạy anim
function openLocks(color,viaKey){
  P.cols.forEach((col,c)=>{const n=col.length;col.forEach((k,j)=>{
    if(k.element==='lock'&&!k.open&&lockIdx(k.color)===color){k.open=true;if(j>=n-visOf(c))P.unlockFx.push({uid:k.uid,color,key:viaKey});}});});
}
// Mỗi lượt di chuyển: mọi thẻ băng đang nằm trên bàn (vùng nhìn thấy) giảm 1
function tickIce(){P.cols.forEach((col,c)=>{const n=col.length;for(let j=Math.max(0,n-visOf(c));j<n;j++){const k=col[j];
  if(k.element==='ice'&&k.n>0){k.n--;(k.n===0?P.iceBreak:P.iceTick).add(k.uid);}}});}
// Chìa bay từ ô chủ đề vừa hoàn thành tới từng ổ khóa cùng màu -> ổ bật mở, xích rơi
function playUnlockFx(root,list,from){
  list.forEach((f,n)=>{
    const e=root.querySelector(`.cell.card[data-uid="${f.uid}"]`);if(!e)return;
    const open=()=>{const lk=e.querySelector('.g-lock');if(lk)lk.src=GIM_BASE+'lock_open.png';e.classList.add('g-opening');
      setTimeout(()=>{const ov=e.querySelector('.g-ov.g-lock');if(ov)ov.remove();e.classList.remove('g-opening');},650);};
    if(!f.key||!from||!e.animate){setTimeout(open,120);return;}
    const r=e.getBoundingClientRect(),sz=r.width*.55;
    const k=document.createElement('img');k.src=GIM_BASE+'key.png';k.className='g-flykey';k.style.filter=`url(#gk${lockIdx(f.color)})`;
    k.style.cssText+=`;width:${sz}px;height:${sz}px;left:${from.left+from.width/2-sz/2}px;top:${from.top+from.height/2-sz/2}px`;
    document.body.append(k);
    const dx=r.left+r.width/2-(from.left+from.width/2),dy=r.top+r.height/2-(from.top+from.height/2);
    const a=k.animate([
      {transform:'translate(0,0) scale(.4) rotate(0deg)',opacity:0},
      {transform:'translate(0,-18px) scale(1.25) rotate(-12deg)',opacity:1,offset:.25},     // chìa bật ra khỏi ô chủ đề
      {transform:'translate(0,-22px) scale(1.25) rotate(12deg)',offset:.45},                 // lắc nhẹ
      {transform:`translate(${dx}px,${dy}px) scale(.9) rotate(${dx<0?-90:90}deg)`,offset:.85}, // lao tới ổ khóa
      {transform:`translate(${dx}px,${dy}px) scale(.8) rotate(${dx<0?-90:90}deg)`,opacity:0}],
      {duration:900,delay:n*90,easing:'ease-in-out',fill:'forwards'});
    a.onfinish=()=>{k.remove();open();};
  });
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
      if(P.ad.topic){P.topicExtra++;fillActiveFromQueue();toast('Đã mở thêm 1 chủ đề');}
      else{P.locked[P.ad.i]=false;P.unlocked=P.ad.i;toast('Đã mở khóa 1 ô chờ');}
      P.ad=null;clearInterval(adTimer);
    }
    renderPlay();
  },1000);
}
function cancelAd(){clearInterval(adTimer);if(P){P.ad=null;renderPlay();}}

function pushHist(){P.hist.push(JSON.stringify({cols:P.cols,slots:P.slots,prog:P.prog,moves:P.moves,topicExtra:P.topicExtra,activeOrder:P.activeOrder,nextTopic:P.nextTopic}));}
function undo(){if(!P||!P.hist.length||P.ad)return;const s=JSON.parse(P.hist.pop());P.cols=s.cols;P.slots=s.slots;P.prog=s.prog;P.moves=s.moves;P.topicExtra=s.topicExtra||0;P.activeOrder=s.activeOrder||boardTopicIndices(P.L);P.nextTopic=s.nextTopic==null?P.activeOrder.length:s.nextTopic;P.over=null;P.pos=posMap();P.prevAct=activeIdx();renderPlay();}
function cardOf(src){return src.type==='board'?P.cols[src.c][src.j]:P.slots[src.i];}
function canDrop(src,t){
  const card=cardOf(src);if(!card||!t)return false;
  if(t.dataset.ti!==undefined){const tp=P.L.topics[+t.dataset.ti];return !!tp&&tp.id===card.topic;}
  if(t.dataset.swapC!==undefined)return src.type==='board'&&+t.dataset.swapC===src.c;
  const i=+t.dataset.i;return src.type==='board'&&P.slots[i]===null&&!P.locked[i];
}
function targetAt(x,y){const e=document.elementFromPoint(x,y);return e&&e.closest('.tile[data-ti],.slot[data-i],.stackbar[data-swap-c]');}
function bindDrag(root){
  root.querySelectorAll('.cell.card[data-src]').forEach(e=>e.addEventListener('pointerdown',ev=>{
    if(P.over||P.ad||ev.button>0)return;ev.preventDefault();
    const src=e.dataset.src==='board'?{type:'board',c:+e.dataset.c,j:+e.dataset.j}:{type:'slot',i:+e.dataset.i};
    if(P.swapMode){if(src.type==='board')swapBoardCard(src.c,src.j);return;}
    const r=e.getBoundingClientRect(),ox=ev.clientX-r.left,oy=ev.clientY-r.top;
    const g=e.cloneNode(true);g.classList.remove('fall','flip');g.classList.add('ghost');
    g.style.cssText=`width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px;`;document.body.append(g);e.classList.add('lift');
    let hover=null;
    const mv=m=>{g.style.left=(m.clientX-ox)+'px';g.style.top=(m.clientY-oy)+'px';const t=targetAt(m.clientX,m.clientY);
      if(hover&&hover!==t){hover.classList.remove('hot');hover.classList.remove('drop-hot');}if(t&&canDrop(src,t)){t.classList.add(t.dataset.swapC!==undefined?'drop-hot':'hot');}hover=t;};
    const up=m=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
      g.remove();e.classList.remove('lift');if(hover){hover.classList.remove('hot');hover.classList.remove('drop-hot');}
      const t=targetAt(m.clientX,m.clientY);
      if(t&&canDrop(src,t))applyMove(src,t);
      else if(t&&t.dataset.ti!==undefined)applyWrong(src,t);          // thả sai chủ đề -> trừ 1 lượt
      else if(t||Math.hypot(m.clientX-ev.clientX,m.clientY-ev.clientY)>20){e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),300);}};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  }));
}
function swapBoardCard(c,j){
  const col=P.cols[c],hidden=Math.max(0,col.length-visOf(c));
  if(c===TCOL||j<hidden||j>=col.length||!hidden)return toast('Cột này chưa có thẻ úp để swap');
  if(isLocked(col[j]))return toast('Thẻ đang bị khóa');
  pushHist();
  tickIce();
  const top=hidden-1;[col[top],col[j]]=[col[j],col[top]];
  P.moves--;P.swapMode=false;checkEnd();renderPlay();
}
function applyMove(src,t){
  if(t.dataset.swapC!==undefined)return swapBoardCard(src.c,src.j);
  pushHist();let card;
  const toTopic=t.dataset.ti!==undefined;
  // Element thẻ bí ẩn: kéo đúng 1 thẻ từ bàn vào chủ đề -> mở các thẻ bí ẩn KỀ SÁT nó (tính vị trí trước khi thẻ rơi)
  if(toTopic&&src.type==='board')neighborCells(src.c,src.j,c=>P.cols[c].length).forEach(([c,j])=>{
    const k=P.cols[c][j];const d=elementOf(k);
    if(d&&d.revealOnNeighborScored&&isLocked(k)){k.revealed=true;P.revealed.add(k.uid);}
  });
  tickIce();             // băng giảm theo lượt (tính trên các thẻ đang có trên bàn lúc di chuyển)
  if(src.type==='board')card=P.cols[src.c].splice(src.j,1)[0];else{card=P.slots[src.i];P.slots[src.i]=null;}
  if(toTopic){const ti=+t.dataset.ti,tp=P.L.topics[ti];P.prog[ti]++;P.bump=ti;
    if(P.prog[ti]>=tp.required)advanceCompletedTopic(ti);
    if(hasKey(tp)&&P.prog[ti]===tp.required){P.keyFrom=t.getBoundingClientRect();openLocks(lockIdx(tp.key),true);}}   // chủ đề mang chìa hoàn thành
  else P.slots[+t.dataset.i]=card;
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
  for(let c=0;c<COLS;c++){const col=P.cols[c],hidden=Math.max(0,col.length-visOf(c));if(hidden>0){for(let j=hidden;j<col.length;j++)if(!isLocked(col[j]))return true;}}
  return false;
}
function checkEnd(){
  if(P.L.topics.every((t,i)=>P.prog[i]>=t.required))P.over='win';
  else if(P.moves<=0)P.over='lose';
  else if(!hasMove()&&!P.locked.includes(true))P.over='stuck';   // còn ô khóa thì vẫn có thể xem QC để mở
}
