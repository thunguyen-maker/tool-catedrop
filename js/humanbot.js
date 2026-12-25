/* ================= Bot "người chơi" =================
 * Khác "🤖 Bot tự chơi" (đọc lời giải của solver, biết hết cả thẻ úp), bot này chỉ biết những gì người chơi thấy:
 *  - chỉ thấy thẻ đang hiện trên bàn + thẻ trong ô chờ; thẻ úp chưa từng lật ra thì KHÔNG biết là chủ đề nào;
 *  - nhớ mọi thẻ đã từng thấy; thua (hết lượt / hết nước) thì tự chơi lại và dùng những gì đã nhớ (tối đa HB_MAXA lần);
 *  - mỗi nước: tìm kiếm chùm (beam) vài bước dựa trên thẻ đã biết, ưu tiên lật thẻ úp chưa biết khi chưa có nước tốt.
 * Cùng thuật toán với tools/sim_learning.js (dùng để đề xuất số lượt). */
let HB_SLOTPEN=0;   // điểm phạt mỗi thẻ nằm trong ô chờ: 0 vì đưa thẻ xuống ô chờ không bị phạt gì thêm (chỉ tốn 1 lượt)
const HB_MAXA=10,HB_BEAM=16,HB_DEPTH=5,HB_EXPLORE=14;
let HB=null;   // {seen:Set<cid>, attempt, tabu:Set}

function hbModel(){
  const L=P.L;
  return {nT:L.topics.length,need:L.topics.map(t=>t.required),
    keyOf:L.topics.map(t=>hasKey(t)?lockIdx(t.key):-1),
    maxSlots:P.locked.filter(x=>!x).length,lim:MAX_ACTIVE+P.topicExtra};
}
function hbState(){
  const idx=new Map(P.L.topics.map((t,i)=>[t.id,i]));
  const conv=k=>{const o={id:k.cid,t:idx.has(k.topic)?idx.get(k.topic):-1,k:0,p:0};
    if(k.element==='mystery')o.k=k.revealed?0:1;
    else if(k.element==='ice'){const n=iceLeft(k);if(n>0){o.k=2;o.p=n;}}
    else if(k.element==='lock'&&!k.open){o.k=3;o.p=lockIdx(k.color);}
    return o;};
  return {cols:P.cols.map(c=>c.map(conv)),slots:P.slots.filter(Boolean).map(conv),prog:P.prog.slice()};
}
const hbClone=S=>({cols:S.cols.map(c=>c.slice()),slots:S.slots.slice(),prog:S.prog.slice()});
function hbActives(M,S){const a=[];for(let i=0;i<M.nT&&a.length<M.lim;i++)if(S.prog[i]<M.need[i])a.push(i);return a;}
const hbDone=(M,S)=>S.prog.every((v,i)=>v>=M.need[i]);
function hbTickIce(S){for(let c=0;c<COLS;c++){const r=S.cols[c];for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++)if(r[j].k===2){const n=r[j].p-1;r[j]=n<=0?{...r[j],k:0,p:0}:{...r[j],p:n};}}}
function hbScore(M,S,t){
  S.prog[t]++;
  if(M.keyOf[t]>=0&&S.prog[t]===M.need[t])for(const r of S.cols)for(let j=0;j<r.length;j++)if(r[j].k===3&&r[j].p===M.keyOf[t])r[j]={...r[j],k:0,p:0};
}
function hbReveal(S,c,j){
  neighborCells(c,j,cc=>S.cols[cc].length).forEach(([cc,jj])=>{if(S.cols[cc][jj].k===1)S.cols[cc][jj]={...S.cols[cc][jj],k:0};});
}
function hbMoves(M,S){
  const out=[],a=hbActives(M,S);
  // Luật game: thẻ trong ô chờ KHÔNG tự bay lên chủ đề – phải kéo lên tay (tốn 1 lượt)
  S.slots.forEach((card,si)=>{if(a.includes(card.t))out.push({a:{kind:'slotTopic',si},f:X=>{const x=X.slots.splice(si,1)[0];hbTickIce(X);hbScore(M,X,x.t);}});});
  for(let c=0;c<COLS;c++){
    if(c===TCOL)continue;
    const r=S.cols[c];
    for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++){
      const card=r[j];if(card.k!==0)continue;
      if(a.includes(card.t))out.push({a:{kind:'topic',c,j},f:X=>{hbReveal(X,c,j);hbTickIce(X);const x=X.cols[c].splice(j,1)[0];hbScore(M,X,x.t);}});
      // Thẻ khớp chủ đề đang mở thì thả thẳng vào chủ đề, không đi qua ô chờ
      if(!a.includes(card.t)&&S.slots.length<M.maxSlots)out.push({a:{kind:'slot',c,j},f:X=>{hbReveal(X,c,j);const x=X.cols[c].splice(j,1)[0];hbTickIce(X);X.slots.push(x);}});
      for(let c2=0;c2<COLS;c2++)if(c2!==c&&c2!==TCOL&&S.cols[c2].length<visOf(c2))
        out.push({a:{kind:'empty',c,j,toC:c2},f:X=>{hbReveal(X,c,j);hbTickIce(X);const x=X.cols[c].splice(j,1)[0];X.cols[c2].push(x);}});
      const hidden=r.length-visOf(c);
      if(hidden>0)out.push({a:{kind:'swap',c,j},f:X=>{hbTickIce(X);const t=hidden-1;[X.cols[c][t],X.cols[c][j]]=[X.cols[c][j],X.cols[c][t]];}});
    }
  }
  return out;
}
const hbApply=(S,m)=>{const X=hbClone(S);m.f(X);return X;};
// góc nhìn của người chơi: thẻ chưa từng thấy -> chủ đề ẩn (-1)
function hbView(S){const V=hbClone(S);V.cols=V.cols.map(r=>r.map(x=>HB.seen.has(x.id)?x:{...x,t:-1}));return V;}
function hbEval(M,S){
  let v=0;const a=hbActives(M,S);
  for(let i=0;i<M.nT;i++)v+=100*Math.min(S.prog[i],M.need[i])+(S.prog[i]>=M.need[i]?40:0);
  v-=HB_SLOTPEN*S.slots.length;
  for(const s of S.slots)if(a.includes(s.t))v+=6;
  for(let c=0;c<COLS;c++){const r=S.cols[c];
    for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++)if(a.includes(r[j].t))v+=3;else if(!HB.seen.has(r[j].id))v+=HB_EXPLORE;
    const hid=r.length-visOf(c);
    for(let j=0;j<hid;j++)if(a.includes(r[j].t))v+=Math.max(1,9-(hid-1-j));
  }
  return v;
}
const hbKey=S=>S.cols.map(c=>c.map(x=>x.id+':'+x.k+x.p).join(',')).join('|')+'#'+S.slots.map(x=>x.id).sort().join(',')+'#'+S.prog.join(',');
function hbChoose(M,S){
  const V=hbView(S),noise=HB.attempt===1?20:15;
  let beam=[{S:V,first:null,v:0}],best=null;
  for(let d=0;d<HB_DEPTH;d++){
    const next=[];
    for(const n of beam)for(const m of hbMoves(M,n.S)){
      const X=hbApply(n.S,m);
      if(hbDone(M,X))return n.first||m;
      if(d===0&&HB.tabu.has(hbKey(X)))continue;
      if(!hbMoves(M,X).length)continue;
      next.push({S:X,first:n.first||m,v:hbEval(M,X)-d*0.4+(d===0?Math.random()*noise:0)});
    }
    if(!next.length)break;
    next.sort((x,y)=>y.v-x.v);beam=next.slice(0,HB_BEAM);
    if(!best||beam[0].v>best.v)best=beam[0];
  }
  if(best)return best.first;
  const all=hbMoves(M,V);return all.length?all[Math.floor(Math.random()*all.length)]:null;
}
function hbMark(){   // ghi nhớ mọi thẻ đang nhìn thấy (trừ thẻ "?" chưa lật)
  const see=k=>{if(!(k.element==='mystery'&&!k.revealed))HB.seen.add(k.cid);};
  P.cols.forEach((col,c)=>{if(c===TCOL)return;for(let j=Math.max(0,col.length-visOf(c));j<col.length;j++)see(col[j]);});
  P.slots.forEach(k=>{if(k)HB.seen.add(k.cid);});
}
function hbExec(m){
  const root=$('#stage'),a=m.a,src={type:'board',c:a.c,j:a.j};
  let target=null,apply=null;
  if(a.kind==='slotTopic'){
    const live=[];P.slots.forEach((k,i)=>{if(k)live.push(i);});const i=live[a.si],ti=P.L.topics.findIndex(t=>t.id===P.slots[i].topic);
    target=root.querySelector(`.tile[data-ti="${ti}"]`);const s={type:'slot',i};
    if(!target)return false;return botAnimateMove(s,target,()=>applyMove(s,target));
  }
  if(a.kind==='topic'){const ti=P.L.topics.findIndex(t=>t.id===P.cols[a.c][a.j].topic);target=root.querySelector(`.tile[data-ti="${ti}"]`);apply=()=>applyMove(src,target);}
  else if(a.kind==='slot'){const i=P.slots.findIndex((k,x)=>k===null&&!P.locked[x]);target=root.querySelector(`.slot[data-i="${i}"]`);apply=()=>applyMove(src,target);}
  else if(a.kind==='empty'){target=root.querySelector(`.cell.empty[data-empty-c="${a.toC}"]`);apply=()=>applyMove(src,target);}
  else{target=root.querySelector(`.stackbar[data-swap-c="${a.c}"]`);apply=()=>swapBoardCard(a.c,a.j);}
  if(!target||!apply)return false;
  return botAnimateMove(src,target,apply);
}
function hbRestart(){
  startPlay(P.previewDraft?P.L:null);
  P.botActive=true;P.botHuman=true;HB.tabu=new Set();
  toast(`🧑 Lần ${HB.attempt}/${HB_MAXA}: bot đã nhớ ${HB.seen.size} thẻ`);
  renderPlay();botTimer=setTimeout(botStep,600);
}
function hbStop(msg){if(msg)toast(msg);P.botActive=false;renderPlay();}
function hbStep(){
  if(!P||!P.botActive||!P.botHuman||P.botAnimating||P.hbPaused)return;
  if(P.ad){botTimer=setTimeout(botStep,500);return;}
  if(P.over){
    if(P.over==='win')return hbStop(`🧑 Bot người chơi THẮNG ở lần ${HB.attempt}/${HB_MAXA} · dư ${P.moves} lượt · đã nhớ ${HB.seen.size} thẻ`);
    if(HB.attempt>=HB_MAXA)return hbStop(`🧑 Bot người chơi KHÔNG thắng sau ${HB_MAXA} lần (đã nhớ ${HB.seen.size} thẻ)`);
    HB.attempt++;return hbRestart();
  }
  hbMark();
  const M=hbModel(),S=hbState();HB.tabu.add(hbKey(S));
  let m=null;try{m=hbChoose(M,S);}catch(e){console.warn('human bot',e);return hbStop('Bot người chơi lỗi: '+e.message);}
  if(!m||!hbExec(m)){
    if(HB.attempt>=HB_MAXA)return hbStop(`🧑 Bot người chơi bế tắc, không thắng sau ${HB_MAXA} lần`);
    HB.attempt++;return hbRestart();
  }
}
/* Tạm dừng / tiếp tục: khi bot kẹt, bạn có thể tự mở ô chờ (xem QC), swap, đi vài nước… rồi bấm Tiếp tục để bot chơi tiếp từ bàn hiện tại (vẫn giữ trí nhớ). */
function pauseHumanBot(){
  if(!P||!P.botActive||!P.botHuman)return;
  P.hbPaused=!P.hbPaused;clearTimeout(botTimer);
  if(!P.hbPaused&&!P.botAnimating)botTimer=setTimeout(botStep,200);
  toast(P.hbPaused?'⏸ Bot người chơi đã tạm dừng – bạn có thể tự đi / mở ô chờ rồi bấm Tiếp tục':'▶ Bot người chơi chơi tiếp');
  renderPlay();
}
function toggleHumanBot(){
  if(!P)return;
  if(P.botActive){P.botActive=false;P.botHuman=false;P.hbPaused=false;P.botThinking=false;clearTimeout(botTimer);renderPlay();return;}
  if(P.over||P.hist.length)startPlay(P.previewDraft?P.L:null);
  HB={seen:new Set(),attempt:1,tabu:new Set()};
  P.botActive=true;P.botHuman=true;P.botAnimating=false;
  toast(`🧑 Bot người chơi: chỉ thấy thẻ đang hiện, thua thì nhớ và chơi lại (tối đa ${HB_MAXA} lần)`);
  renderPlay();botTimer=setTimeout(botStep,300);
}
