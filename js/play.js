/* ================= play mode ================= */
let P=null,uidc=0,adTimer=null,botTimer=null;
function startPlay(levelOverride){
  const L=levelOverride||cur(),total=L.waitSlots+L.adSlots;
  clearInterval(adTimer);clearTimeout(botTimer);
  let ci=0;   // cid: mã thẻ cố định giữa các lần chơi lại (bot người chơi dùng để nhớ thẻ đã thấy)
  P={L:clone(L),previewDraft:!!levelOverride,cols:L.cols.map(col=>col.map(k=>{const o=Object.assign({},k,{revealed:false,uid:++uidc,cid:ci++});if(k.element==='ice')o.n=iceLeft(k);if(k.element==='lock')o.open=false;return o;})),
     slots:Array(total).fill(null),locked:Array.from({length:total},(_,i)=>i>=L.waitSlots),ad:null,
     prog:L.topics.map(()=>0),moves:L.moves,over:null,hist:[],pos:new Map(),prevAct:[],bump:-1,wrongTi:-1,shakeSrc:null,unlocked:-1,revealed:new Set(),topicExtra:0,activeOrder:boardTopicIndices(L),nextTopic:Math.min(MAX_ACTIVE,L.topics.length),
     iceTick:new Set(),iceBreak:new Set(),unlockFx:[],keyFrom:null,swapMode:false,botActive:false,botStates:new Set(),botPlan:null,botPlanIndex:0,botThinking:false,botReplayOnly:false};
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
/* Luật game: thẻ trong ô chờ KHÔNG tự bay lên chủ đề – phải kéo lên tay (tốn 1 lượt) như mọi nước đi khác. */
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
    if(!card){const e=el('div','cell empty');if(c!==TCOL){e.dataset.emptyC=c;e.title='Ô trống – kéo thẻ từ cột khác vào đây';}grid.append(e);continue;}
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
  const tools=el('div','ptools');const u=el('button','','↶ Undo'),r=el('button','','⟲ Chơi lại'),sw=el('button',P.swapMode?'pri':'','↔ Swap'),bot=el('button',P.botActive&&!P.botHuman?'pri':'','🤖 Bot tự chơi'),hbot=el('button',P.botActive&&P.botHuman?'pri':'','🧑 Bot người chơi'+(P.botActive&&P.botHuman&&HB?` (lần ${HB.attempt})`:''));hbot.title='Bot chỉ thấy thẻ đang hiện, không biết thẻ úp; thua thì nhớ thẻ đã thấy và chơi lại (tối đa 10 lần)';hbot.onclick=toggleHumanBot;u.onclick=undo;
  const pz=el('button',P.hbPaused?'pri':'',P.hbPaused?'▶ Tiếp tục':'⏸ Tạm dừng');pz.title='Tạm dừng bot người chơi để tự mở ô chờ / dùng booster, rồi bấm Tiếp tục';pz.onclick=pauseHumanBot;r.onclick=()=>startPlay(P.previewDraft?P.L:null);sw.title='Bật Swap, sau đó bấm một thẻ đang hiện trên board để đổi với thẻ dưới cùng của cột úp cùng cột';sw.onclick=()=>{P.swapMode=!P.swapMode;renderPlay();};bot.title='Bot tự chọn và thực hiện các nước đi hợp lệ';bot.onclick=toggleBot;tools.append(u,r,sw,bot,hbot);if(P.botActive&&P.botHuman)tools.append(pz);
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

/* Tốc độ bot: thời gian bay của thẻ và khoảng nghỉ giữa 2 nước (ms). Trước đây 520 + 520 ms/nước. */
const BOT_MOVE_MS=180,BOT_GAP_MS=60,BOT_THINK_MS=5000;   // BOT_THINK_MS: chờ solver tối đa bao lâu trước khi bot tự chơi
function botSources(){
  const out=[];
  for(let c=0;c<COLS;c++)if(c!==TCOL){const col=P.cols[c],n=col.length;for(let j=Math.max(0,n-visOf(c));j<n;j++)if(!isLocked(col[j]))out.push({type:'board',c,j});}
  for(let i=0;i<P.slots.length;i++)if(P.slots[i])out.push({type:'slot',i});
  return out;
}
function botStateKey(){
  if(!P)return '';
  // Bỏ moves khỏi key: swap ngược về cùng bố cục phải được xem là một vòng lặp.
  return JSON.stringify({cols:P.cols,slots:P.slots,prog:P.prog,active:P.activeOrder,extra:P.topicExtra});
}
function botAnimateMove(src,target,apply){
  if(!P||!target)return false;
  const root=$('#stage'),sel=src.type==='board'?`.cell.card[data-src="board"][data-c="${src.c}"][data-j="${src.j}"]`:`.cell.card[data-src="slot"][data-i="${src.i}"]`,source=root.querySelector(sel);
  if(!source){apply();return true;}
  const sr=source.getBoundingClientRect(),tr=target.getBoundingClientRect(),ghost=source.cloneNode(true);
  ghost.classList.remove('fall','flip','lift','topic-enter');ghost.classList.add('ghost');
  ghost.style.cssText=`width:${sr.width}px;height:${sr.height}px;left:${sr.left}px;top:${sr.top}px;`;
  document.body.append(ghost);source.classList.add('lift');target.classList.add(target.dataset.swapC!==undefined?'drop-hot':'hot');
  P.botAnimating=true;
  const dx=tr.left+tr.width/2-(sr.left+sr.width/2),dy=tr.top+tr.height/2-(sr.top+sr.height/2);
  const anim=ghost.animate([
    {transform:'translate(0,0) scale(1) rotate(0deg)',opacity:.9},
    {transform:`translate(${dx*.72}px,${dy*.72}px) scale(1.08) rotate(-3deg)`,opacity:1,offset:.72},
    {transform:`translate(${dx}px,${dy}px) scale(.82) rotate(0deg)`,opacity:.35}],
    {duration:BOT_MOVE_MS,easing:'cubic-bezier(.22,.8,.28,1)',fill:'forwards'});
  let finished=false;
  // Hoạt ảnh không chạy khi tab bị ẩn/không focus hoặc trình duyệt giảm chuyển động -> onfinish không bao giờ tới và bot đứng im.
  // Luôn có timer dự phòng để nước đi vẫn được thực hiện.
  const finish=()=>{if(finished)return;finished=true;ghost.remove();source.classList.remove('lift');target.classList.remove('hot','drop-hot');if(P){P.botAnimating=false;apply();if(P.botActive&&(P.botHuman||!P.over)&&!P.ad)botTimer=setTimeout(botStep,BOT_GAP_MS);}};
  anim.onfinish=finish;setTimeout(finish,BOT_MOVE_MS+250);
  return true;
}
function botPlanAction(a){
  if(!a||!P||P.over||P.ad)return false;
  const root=$('#stage');
  const runMove=(src,target)=>{
    if(!target||!canDrop(src,target))return false;
    if(P.botReplayInstant){applyMove(src,target);return true;}
    return botAnimateMove(src,target,()=>applyMove(src,target));
  };
  if(a.type==='swap'){
    const key=botStateKey()+'#swap:'+a.c+':'+a.j;if(P.botStates.has(key)&&!P.botReplayInstant)return false;
    P.botStates.add(key);const target=root.querySelector(`.stackbar[data-swap-c="${a.c}"]`),src={type:'board',c:a.c,j:a.j};
    if(P.botReplayInstant){if(!target)return false;swapBoardCard(a.c,a.j);return true;}
    return botAnimateMove(src,target,()=>swapBoardCard(a.c,a.j));
  }
  if(a.type==='board-topic'){
    const src={type:'board',c:a.c,j:a.j},t=root.querySelector(`.tile[data-ti="${a.topic}"]`);
    if(t)return runMove(src,t);return false;
  }
  if(a.type==='slot-topic'){
    let slot=-1;for(let i=0;i<P.slots.length;i++)if(P.slots[i]&&P.slots[i].topic===P.L.topics[a.topic]?.id){slot=i;break;}
    const src=slot<0?null:{type:'slot',i:slot},t=root.querySelector(`.tile[data-ti="${a.topic}"]`);
    if(src&&t)return runMove(src,t);return false;
  }
  if(a.type==='board-empty'){
    const src={type:'board',c:a.c,j:a.j},t=root.querySelector(`.cell.empty[data-empty-c="${a.toC}"]`);
    if(t)return runMove(src,t);return false;
  }
  if(a.type==='board-slot'){
    const src={type:'board',c:a.c,j:a.j};
    for(let i=0;i<P.slots.length;i++){const t=root.querySelector(`.slot[data-i="${i}"]`);if(t&&runMove(src,t))return true;}
  }
  return false;
}

function prepareBotPlan(){
  if(!P)return false;
  if(!P.previewDraft&&lastSolve&&lastSolve.status==='solved'&&Array.isArray(lastSolve.path)&&lastSolve.path.length){P.botPlan=lastSolve.path.slice();P.botPlanIndex=0;return true;}
  P.botThinking=true;toast('Bot đang lấy đường giải…');
  const game=P;
  if(game.botStop)game.botStop();
  // Không có lời giải (solver chưa ra / quá lâu) thì KHÔNG dừng: bot tự chơi theo luật riêng (botTryMove) thay vì đứng im.
  const fallback=msg=>{if(P!==game||!P.botActive||!P.botThinking)return;clearTimeout(game.botThinkTimer);P.botThinking=false;if(game.botStop)game.botStop();toast(msg);botStep();};
  // Giải trực tiếp (không dùng Web Worker): mở bằng file:// thì worker tạo từ blob có thể không chạy, làm bot đứng im.
  const input={waitSlots:P.L.waitSlots,hiddenRows:P.L.hiddenRows,topics:clone(P.L.topics),cols:clone(P.L.cols)};
  game.botStop=()=>{game.botSolveCancelled=true;};
  setTimeout(()=>{
    if(game.botSolveCancelled||P!==game||!P.botActive||!P.botThinking)return;
    let r=null;try{r=solve(input,{nodes:300000,beam:30});}catch(e){console.warn('bot solve',e);toast('Solver lỗi: '+e.message);}
    if(P!==game||!P.botActive||!P.botThinking)return;
    if(r&&r.status==='solved'&&Array.isArray(r.path)&&r.path.length){clearTimeout(game.botThinkTimer);P.botThinking=false;P.botPlan=r.path;P.botPlanIndex=0;toast('Bot đã tìm được đường giải');botStep();}
    else fallback('Solver chưa tìm được đường giải – bot tự chơi theo luật riêng');
  },30);
  game.botThinkTimer=setTimeout(()=>fallback('Solver chạy quá lâu – bot tự chơi theo luật riêng'),BOT_THINK_MS);
  return false;
}
function botTryMove(){
  if(!P||P.over||P.ad)return false;
  const root=$('#stage'),act=activeIdx(),sources=botSources();
  for(const src of sources){
    const card=cardOf(src);if(!card)continue;
    for(const ti of act){if(card.topic!==P.L.topics[ti].id)continue;const t=root.querySelector(`.tile[data-ti="${ti}"]`);if(t&&canDrop(src,t))return botAnimateMove(src,t,()=>applyMove(src,t));}
  }
  for(const src of sources){if(src.type!=='board')continue;for(let c=0;c<COLS;c++){if(c===TCOL||c===src.c||P.cols[c].length>=visOf(c))continue;const t=root.querySelector(`.cell.empty[data-empty-c="${c}"]`);if(t&&canDrop(src,t))return botAnimateMove(src,t,()=>applyMove(src,t));}}
  for(const src of sources){if(src.type!=='board')continue;for(let i=0;i<P.slots.length;i++){const t=root.querySelector(`.slot[data-i="${i}"]`);if(t&&canDrop(src,t))return botAnimateMove(src,t,()=>applyMove(src,t));}}
  const activeIds=new Set(act.map(i=>P.L.topics[i].id)),free=P.slots.some((k,i)=>k===null&&!P.locked[i]);
  for(const src of sources)if(src.type==='board'){
    const col=P.cols[src.c],hidden=Math.max(0,col.length-visOf(src.c));if(hidden<=0)continue;
    const freeOtherColumn=P.cols.some((other,c)=>c!==TCOL&&c!==src.c&&other.length<visOf(c));
    const incoming=col[hidden-1];
    // An inactive stack card is allowed only when it can be moved away after
    // the swap (free hold slot or another empty board column). This lets the
    // bot handle 2–3 swap setups without returning to blind swap loops.
    if(!incoming||isLocked(incoming)||(!free&&!freeOtherColumn&&!activeIds.has(incoming.topic)))continue;
    const key=botStateKey()+'#swap:'+src.c+':'+src.j;if(P.botStates.has(key))continue;
    P.botStates.add(key);const target=root.querySelector(`.stackbar[data-swap-c="${src.c}"]`);return botAnimateMove(src,target,()=>swapBoardCard(src.c,src.j));
  }
  return false;
}

function jumpToSolutionPath(path){
  if(!Array.isArray(path)||!path.length)return false;
  mode='play';$('#tabEdit').className='';$('#tabPlay').className='on';startPlay();
  P.botPlan=path.slice();P.botPlanIndex=0;P.botReplayOnly=true;P.botReplayInstant=true;P.botActive=false;P.botStates=new Set();
  let applied=0,failed=false;
  while(P.botPlanIndex<P.botPlan.length&&!P.over){
    const moved=botPlanAction(P.botPlan[P.botPlanIndex]);
    if(!moved){failed=true;break;}
    P.botPlanIndex++;applied++;
  }
  P.botPlan=null;P.botPlanIndex=0;P.botReplayOnly=false;P.botReplayInstant=false;P.botActive=false;renderPlay();
  toast(failed?`Đã đi nhanh ${applied}/${path.length} bước; không thể áp dụng tiếp`:`Đã đi nhanh tới bước ${applied} — bạn có thể tự giải tiếp`);
  return !failed;
}

function botStep(){
  if(!P||!P.botActive||P.botThinking||P.botAnimating)return;
  if(P.botHuman)return hbStep();
  if(P.over||P.ad){P.botActive=false;renderPlay();return;}
  const key=botStateKey();
  if(P.botStates.has(key)){P.botActive=false;toast('Bot dừng: phát hiện vòng lặp swap');renderPlay();return;}
  P.botStates.add(key);
  let moved=false;
  if(P.botPlan&&P.botPlanIndex<P.botPlan.length){
    moved=botPlanAction(P.botPlan[P.botPlanIndex]);
    if(moved)P.botPlanIndex++;
    else{
      const replay=P.botReplayOnly;P.botPlan=null;P.botPlanIndex=0;
      if(replay){P.botActive=false;toast('Không thể áp dụng tiếp bước lời giải trên bàn hiện tại');renderPlay();return;}
    }
  }
  if(!moved){
    if(P.botReplayOnly&&(!P.botPlan||P.botPlanIndex>=P.botPlan.length)){
      P.botActive=false;P.botReplayOnly=false;toast('Đã đi đến bước solver bị kẹt — bạn có thể tự giải tiếp');renderPlay();return;
    }
    moved=botTryMove();
  }
  if(!moved){P.botActive=false;renderPlay();return;}
  if(!P.botAnimating)botTimer=setTimeout(botStep,BOT_GAP_MS);
}
function toggleBot(){
  if(!P)return;
  P.botActive=!P.botActive;clearTimeout(botTimer);P.botHuman=false;
  if(P.botActive){P.botStates=new Set();P.botPlan=null;P.botPlanIndex=0;P.botAnimating=false;P.botReplayOnly=false;prepareBotPlan();}
  renderPlay();
  // Kể cả khi đã có sẵn lời giải (từ "Kiểm tra") vẫn phải khởi động bot, nếu không nó bật mà đứng im.
  if(P.botActive&&!P.botThinking)botTimer=setTimeout(botStep,100);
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
  if(t.dataset.emptyC!==undefined)return src.type==='board'&&+t.dataset.emptyC!==src.c;
  const i=+t.dataset.i;return src.type==='board'&&P.slots[i]===null&&!P.locked[i];
}
function targetAt(x,y){const e=document.elementFromPoint(x,y);return e&&e.closest('.tile[data-ti],.slot[data-i],.stackbar[data-swap-c],.cell.empty[data-empty-c]');}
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
// Element thẻ bí ẩn: một thẻ trên bàn rời khỏi chỗ -> lật các thẻ bí ẩn KỀ SÁT nó (tính vị trí trước khi thẻ rơi)
function revealAround(src){
  if(src.type!=='board')return;
  neighborCells(src.c,src.j,c=>P.cols[c].length).forEach(([c,j])=>{
    const k=P.cols[c][j];const d=elementOf(k);
    if(d&&d.revealOnNeighborMoved&&isLocked(k)){k.revealed=true;P.revealed.add(k.uid);}
  });
}
function applyMove(src,t){
  if(t.dataset.swapC!==undefined)return swapBoardCard(src.c,src.j);
  if(t.dataset.emptyC!==undefined){
    if(src.type!=='board'||+t.dataset.emptyC===src.c||!canDrop(src,t))return;
    pushHist();revealAround(src);tickIce();const card=P.cols[src.c].splice(src.j,1)[0];P.cols[+t.dataset.emptyC].push(card);P.moves--;checkEnd();renderPlay();return;
  }
  pushHist();let card;
  const toTopic=t.dataset.ti!==undefined;
  revealAround(src);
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
  for(let c=0;c<COLS;c++){const col=P.cols[c];for(let j=Math.max(0,col.length-visOf(c));j<col.length;j++){if(isLocked(col[j]))continue;if(free||act.includes(col[j].topic))return true;for(let tc=0;tc<COLS;tc++)if(tc!==TCOL&&tc!==c&&P.cols[tc].length<visOf(tc))return true;}}
  for(let c=0;c<COLS;c++){const col=P.cols[c],hidden=Math.max(0,col.length-visOf(c));if(hidden>0){for(let j=hidden;j<col.length;j++)if(!isLocked(col[j]))return true;}}
  // thẻ board -> ô trống của cột khác
  for(let c=0;c<COLS;c++){if(c===TCOL)continue;const col=P.cols[c];if(!col.slice(Math.max(0,col.length-visOf(c))).some(k=>!isLocked(k)))continue;
    for(let c2=0;c2<COLS;c2++)if(c2!==c&&c2!==TCOL&&P.cols[c2].length<visOf(c2))return true;}
  return false;
}
/* Cứu kẹt theo game gốc (RescueGimmickDeadlockIfNeeded): mọi thẻ trên bàn đều bị khóa (❓/băng/khóa) VÀ ô chờ trống
 * -> mở hết thẻ đang hiện. Solver cố ý không tính luật này (solver game gốc cũng vậy): level phải giải được mà không cần cứu. */
function rescueLocked(){
  if(P.slots.some(Boolean))return false;
  const vis=[];P.cols.forEach((col,c)=>{for(let j=Math.max(0,col.length-visOf(c));j<col.length;j++)vis.push(col[j]);});
  if(!vis.length||vis.some(k=>!isLocked(k)))return false;
  vis.forEach(k=>{
    if(k.element==='mystery'){k.revealed=true;P.revealed.add(k.uid);}
    else if(k.element==='ice'){k.n=0;P.iceBreak.add(k.uid);}
    else if(k.element==='lock'){k.open=true;P.unlockFx.push({uid:k.uid,color:lockIdx(k.color),key:false});}   // ổ cùng màu còn úp vẫn khóa, chờ chìa
  });
  return true;
}
function checkEnd(){
  if(P.L.topics.every((t,i)=>P.prog[i]>=t.required))P.over='win';
  else if(P.moves<=0)P.over='lose';
  else if(rescueLocked())toast('Mọi thẻ đều bị khóa – tự mở các thẻ trên bàn');
  else if(!hasMove()&&!P.locked.includes(true))P.over='stuck';   // còn ô khóa thì vẫn có thể xem QC để mở
}
