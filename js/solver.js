function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function capOf(L,c){return c===TCOL?0:L.hiddenRows+visOf(c);}
function capacity(L){let s=0;for(let c=0;c<COLS;c++)s+=capOf(L,c);return s;}

/* Đổi số này mỗi khi sửa luật, solver hoặc cách chấm điểm: kết quả check đã lưu sẽ tự hết hạn. */
const SOLVER_VERSION=7;

/* ================= Mô hình luật chơi (dùng chung cho solver và người chơi mô phỏng) =================
 * Luật phải khớp elements.js / play.js. Trạng thái: {rem: cột thẻ, slots: ô chờ, prog: tiến độ chủ đề}.
 * Mã thẻ (số): topic + 100*kind + 1000*tham số.  topic 0..98 = chủ đề, 99 = không có trong level.
 *   kind 0 = thẻ thường/đã mở · 1 = bí ẩn còn khóa · 2 = băng (tham số = số còn lại) · 3 = khóa (tham số = màu) */
function makeModel(L){
  const T=L.topics,N=T.length,idx=new Map(T.map((t,i)=>[t.id,i])),need=T.map(t=>t.required),maxSlots=L.waitSlots;
  const tp=v=>{const x=v%100;return x===99?-1:x;},kind=v=>Math.floor(v/100)%10,par=v=>Math.floor(v/1000);
  const keyOf=T.map(t=>hasKey(t)?lockIdx(t.key):-1),cnt=T.map(()=>0);
  const rem0=L.cols.map(col=>col.map(k=>{const i=idx.has(k.topic)?idx.get(k.topic):-1;if(i>=0)cnt[i]++;const b=i<0?99:i;
    if(k.element==='mystery')return b+100;if(k.element==='ice')return b+200+1000*iceLeft(k);if(k.element==='lock')return b+300+1000*lockIdx(k.color);return b;}));
  const sumNeed=need.reduce((a,b)=>a+b,0),first=(rem,c)=>Math.max(0,rem[c].length-visOf(c));
  const act=p=>{const a=[];for(let i=0;i<N&&a.length<MAX_ACTIVE;i++)if(p[i]<need[i])a.push(i);return a;};
  const hatNear=(rem,c,j)=>neighborCells(c,j,cc=>rem[cc].length).filter(([cc,jj])=>kind(rem[cc][jj])===1);
  // Thẻ kề sát rời khỏi chỗ (vào chủ đề, xuống ô chờ hoặc sang cột khác) -> lật thẻ bí ẩn
  const reveal=(rem,c,j)=>hatNear(rem,c,j).forEach(([cc,jj])=>{rem[cc][jj]%=100;});
  const tickIce=rem=>{for(let c=0;c<COLS;c++){const r=rem[c];for(let j=first(rem,c);j<r.length;j++)if(kind(r[j])===2){const n=par(r[j])-1,b=r[j]%100;r[j]=n<=0?b:b+200+1000*n;}}};
  const score=(rem,prog,i)=>{prog[i]++;if(keyOf[i]>=0&&prog[i]===need[i])for(const r of rem)for(let j=0;j<r.length;j++)if(kind(r[j])===3&&par(r[j])===keyOf[i])r[j]%=100;};
  const gather=(rem,slots,prog)=>{let again=true;while(again){again=false;const a=act(prog);for(let i=0;i<slots.length;i++)if(a.includes(slots[i])){score(rem,prog,slots.splice(i,1)[0]);i--;again=true;}}};
  function apply(s,m){
    const rem=s.rem.map(r=>r.slice()),slots=s.slots.slice(),prog=s.prog.slice();
    if(m.type==='slot-topic'){tickIce(rem);slots.splice(m.slot,1);score(rem,prog,m.topic);}
    else if(m.type==='swap'){tickIce(rem);const r=rem[m.c],top=first(rem,m.c)-1;[r[top],r[m.j]]=[r[m.j],r[top]];}
    else{
      reveal(rem,m.c,m.j);tickIce(rem);const card=rem[m.c].splice(m.j,1)[0];   // băng tính trên bàn TRƯỚC khi thẻ rơi
      if(m.type==='board-topic')score(rem,prog,m.topic);
      else if(m.type==='board-empty')rem[m.toC].push(card);
      else{slots.push(tp(card));gather(rem,slots,prog);}
    }
    return {rem,slots,prog};
  }
  /* Mọi nước đi hợp lệ, chia theo nhóm. */
  function moves(s){
    const a=act(s.prog),match=[],empty=[],hold=[],swap=[],seen=new Set();
    s.slots.forEach((t,i)=>{if(a.includes(t)&&!seen.has(t)){seen.add(t);match.push({type:'slot-topic',slot:i,topic:t});}});
    for(let c=0;c<COLS;c++){if(c===TCOL)continue;const r=s.rem[c],f=first(s.rem,c);
      for(let j=f;j<r.length;j++){if(kind(r[j])!==0)continue;const t=tp(r[j]);
        if(a.includes(t))match.push({type:'board-topic',c,j,topic:t});
        for(let tc=0;tc<COLS;tc++)if(tc!==TCOL&&tc!==c&&s.rem[tc].length<visOf(tc))empty.push({type:'board-empty',c,j,toC:tc});
        if(s.slots.length<maxSlots)hold.push({type:'board-slot',c,j,topic:t});
        if(f)swap.push({type:'swap',c,j});}}
    return {act:a,match,empty,hold,swap};
  }
  /* Khóa nhận dạng thế cờ, bỏ qua khác biệt chỉ là hình thức. Vị trí chỉ quan trọng với thẻ bí ẩn (ô kề sát), nên:
   * cặp cột không còn thẻ bí ẩn -> thứ tự thẻ trên bàn và thứ tự cột không tính;
   * cặp cột còn thẻ bí ẩn -> giữ nguyên thứ tự, chỉ coi hai chiều trái/phải là một. */
  const PAIRS=[];for(let c=0;c<COLS;c++)if(c!==TCOL){const p=PAIRS[PAIRS.length-1];if(p&&p[p.length-1]===c-1)p.push(c);else PAIRS.push([c]);}
  // Khóa là mã băm 64 bit gói trong 4 ký tự (nhanh hơn chuỗi đầy đủ; Map của V8 chậm với số thực lớn). Phần không tính thứ tự được cộng dồn.
  const mix=(h,m)=>{h=Math.imul(h^h>>>15,m);h=Math.imul(h^h>>>13,0x5bd1e995);return h^h>>>16;};
  const hash=(s,m)=>{
    let total=0;
    for(const p of PAIRS){
      const fixed=p.some(c=>s.rem[c].some(v=>kind(v)===1));let pair=0;
      for(const c of p){const r=s.rem[c],f=fixed?r.length:first(s.rem,c);let h=r.length+1,loose=0;
        for(let j=0;j<f;j++)h=mix(h+r[j]+1,m);
        for(let j=f;j<r.length;j++)loose=loose+mix(r[j]+7,m)|0;
        const col=mix(h+loose+(fixed?5:0),m);if(fixed)pair=pair+col|0;else total=total+col|0;}
      if(fixed)total=total+mix(pair+11,m)|0;
    }
    let slots=0;for(const t of s.slots)slots=slots+mix(t+101,m)|0;
    let h=mix(total+slots,m);for(const v of s.prog)h=mix(h+v+1,m);return h>>>0;
  };
  const key=s=>{const a=hash(s,0x2c1b3c6d),b=hash(s,0x297a2d39);return String.fromCharCode(a>>>16,a&65535,b>>>16,b&65535);};
  const left=s=>{let n=sumNeed;for(const v of s.prog)n-=v;return n;};
  // Mỗi thẻ còn lại tốn ít nhất 1 lượt; thẻ đang ở ô chờ có thể được tự gom miễn phí.
  const bound=s=>{const n=left(s);return n?Math.max(1,n-s.slots.length):0;};
  return {start:{rem:rem0,slots:[],prog:T.map(()=>0)},enough:cnt.every((n,i)=>n>=need[i]),sumNeed,maxSlots,act,apply,moves,key,left,bound,first,tp,kind,hatNear};
}

/* ================= Solver =================
 * opts: số trạng thái tối đa, hoặc {nodes, improve, beam}. Không phụ thuộc L.moves: giao diện tự so moves với số lượt tìm được.
 *  1. Tìm nhanh một lời giải theo chiều sâu (ưu tiên xếp thẻ, bỏ các nước vòng vo).
 *  2. Chưa ra: beam search. Vẫn chưa ra: vét cạn mọi nước hợp lệ; chỉ khi vét hết mới kết luận "unsolvable".
 *  3. Rút ngắn lời giải bằng beam search. exact = số lượt chạm cận dưới, tức chắc chắn tối thiểu.
 * improve:false = bỏ mọi bước beam search (dùng khi cần sàng lọc nhanh). */
function solve(L,opts){
  const o=typeof opts==='object'&&opts?opts:{nodes:opts},nodeCap=o.nodes||300000,width=o.improve===false?0:(o.beam||30),M=makeModel(L);
  if(!M.enough)return {status:'invalid',nodes:0,path:[]};
  const lower=M.bound(M.start);let nodes=0,aborted=false,best=null,deepest=[];
  if(!M.left(M.start))return {status:'solved',minMoves:0,lowerBound:0,slotMoves:0,swapMoves:0,exact:true,nodes:0,path:[]};

  const seen=new Map(),dfsCap=width?nodeCap/3:nodeCap;
  function dfs(s,budget,path){
    if(!M.left(s)){best=path.slice();return true;}
    if(++nodes>dfsCap){aborted=true;return false;}
    if(path.length>deepest.length)deepest=path.slice();
    if(M.bound(s)>budget)return false;
    const k=M.key(s),old=seen.get(k);if(old!==undefined&&old>=budget)return false;seen.set(k,budget);
    const mv=M.moves(s),a=mv.act,prev=path[path.length-1],near=m=>m.type==='slot-topic'?0:M.hatNear(s.rem,m.c,m.j).length;
    const rank=(list,f)=>list.map(m=>[f(m),m]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
    const go=list=>{for(const m of list){path.push(m);const ok=dfs(M.apply(s,m),budget-1,path);path.pop();if(ok)return true;if(aborted)return false;}return false;};
    if(go(rank(mv.match,m=>m.type==='slot-topic'?9:near(m)))||aborted)return !aborted;
    // Không đẩy thẻ qua lại giữa hai cột trong cùng một đợt dọn chỗ
    if(go(mv.empty.filter(m=>{
      if(prev&&prev.type==='board-empty'&&prev.c===m.toC&&prev.toC===m.c)return false;
      for(let i=path.length-1;i>=0&&path[i].type==='board-empty';i--)if(path[i].c===m.c&&path[i].toC===m.toC)return false;
      return true;}))||aborted)return !aborted;
    // Đỗ vào ô chờ: ưu tiên làm rơi xuống thẻ đang cần
    if(go(rank(mv.hold,m=>{const r=s.rem[m.c],f=M.first(s.rem,m.c);let v=4-(m.j-f);if(f&&M.kind(r[f-1])===0)v+=a.includes(M.tp(r[f-1]))?1000:10;return v;}))||aborted)return !aborted;
    if(prev&&prev.type==='swap')return false;
    const room=s.slots.length<M.maxSlots||s.rem.some((r,c)=>c!==TCOL&&r.length<visOf(c));
    return go(rank(mv.swap.filter(m=>{const top=s.rem[m.c][M.first(s.rem,m.c)-1];return M.kind(top)===0&&(room||a.includes(M.tp(top)));}),
      m=>(a.includes(M.tp(s.rem[m.c][M.first(s.rem,m.c)-1]))?20:10)+(a.includes(M.tp(s.rem[m.c][m.j]))?0:1)));
  }
  dfs(M.start,Math.max(64,M.sumNeed*3+M.maxSlots),[]);
  seen.clear();

  const unwind=n=>{const p=[];for(;n.m;n=n.up)p.push(n.m);return p.reverse();};
  // Đi từng lượt một, mỗi lượt giữ lại `size` thế cờ hứa hẹn nhất; trả về lời giải ngắn hơn `limit` hoặc null.
  function beam(size,limit){
    let layer=[{s:M.start}];
    for(let d=1;layer.length&&d<limit;d++){
      const next=new Map();
      for(const n of layer){
        const mv=M.moves(n.s);
        for(const m of [...mv.match,...mv.hold,...mv.empty,...mv.swap]){
          nodes++;const s=M.apply(n.s,m);if(!M.left(s))return unwind({m,up:n});
          const b=M.bound(s);if(d+b>=limit)continue;
          const k=M.key(s);if(next.has(k))continue;
          // Ít lượt còn lại trước; sau đó nhiều thẻ xếp được ngay, ít thẻ bị khóa, ít ô chờ bị chiếm
          let ready=0,hat=0;const on=M.act(s.prog);
          for(let c=0;c<COLS;c++)for(let j=M.first(s.rem,c);j<s.rem[c].length;j++){const v=s.rem[c][j];if(M.kind(v))hat++;else if(on.includes(M.tp(v)))ready++;}
          next.set(k,{s,m,up:n,k,f:b*4-Math.min(ready,6)+hat*.5+s.slots.length*1.5});
        }
      }
      layer=[...next.values()].sort((x,y)=>x.f-y.f||(x.k<y.k?-1:1)).slice(0,size);
    }
    return null;
  }
  if(!best&&aborted&&width)best=beam(width,M.sumNeed*2+M.maxSlots)||beam(width*4,M.sumNeed*2+M.maxSlots);
  if(!best&&(width||!aborted)){
    const known=new Set([M.key(M.start)]),stack=[{s:M.start}],cap=nodes+nodeCap;aborted=false;
    while(stack.length&&!best){
      const n=stack.pop();if(++nodes>cap){aborted=true;break;}
      const mv=M.moves(n.s);
      for(const m of [...mv.swap,...mv.hold,...mv.empty,...mv.match]){
        const s=M.apply(n.s,m),x={s,m,up:n};if(!M.left(s)){best=unwind(x);break;}
        const k=M.key(s);if(!known.has(k)){known.add(k);stack.push(x);}
      }
    }
    if(!best&&!aborted)return {status:'unsolvable',nodes,path:[],reached:0};
  }
  if(!best)return {status:'unknown',nodes,path:deepest,reached:deepest.length};

  if(width&&best.length>lower)best=beam(width,best.length)||best;
  return {status:'solved',minMoves:best.length,lowerBound:lower,exact:best.length===lower,nodes,path:best,
    slotMoves:best.filter(m=>m.type==='board-slot').length,swapMoves:best.filter(m=>m.type==='swap').length};
}

/* ================= Người chơi mô phỏng =================
 * Chơi nhiều ván theo thói quen: thấy thẻ khớp thì xếp, không thì đỗ thẻ (thích lật "?"), đôi khi đi nhầm; không dùng Swap.
 * Kẹt = thua. Hạt giống cố định nên cùng một level luôn ra cùng kết quả. */
function simulatePlay(L,runs=150,mistake=.1){
  const M=makeModel(L);let x=20261222,wins=0,progress=0,parks=0;
  const rnd=()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;},pick=a=>a[Math.floor(rnd()*a.length)];
  for(let g=0;g<runs;g++){
    let s=M.start,p=0;
    for(let step=0;step<M.sumNeed*3&&M.left(s);step++){
      const mv=M.moves(s),park=[...mv.hold,...mv.empty];let m;
      if(mv.match.length&&(rnd()>=mistake||!park.length))m=pick(mv.match);
      else{if(!park.length)break;const hats=park.filter(q=>M.hatNear(s.rem,q.c,q.j).length);m=pick(hats.length&&rnd()<.6?hats:park);p++;}
      s=M.apply(s,m);
    }
    const l=M.left(s);if(!l)wins++;progress+=1-l/M.sumNeed;parks+=p/M.sumNeed;
  }
  return {clear:wins/runs,progress:progress/runs,parks:parks/runs};
}
function distribute(pool,L){
  const caps=[...Array(COLS)].map((_,c)=>capOf(L,c)),total=caps.reduce((a,b)=>a+b,0),N=pool.length;
  const lens=caps.map(c=>Math.floor(N*c/total));let rest=N-lens.reduce((a,b)=>a+b,0);
  while(rest>0){const cand=lens.map((_,c)=>c).filter(c=>lens[c]<caps[c]);lens[cand[Math.floor(Math.random()*cand.length)]]++;rest--;}
  let p=0;return lens.map(n=>{const a=pool.slice(p,p+n);p+=n;return a;});
}
