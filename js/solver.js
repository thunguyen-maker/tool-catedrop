function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function capOf(L,c){return c===TCOL?0:L.hiddenRows+visOf(c);}
function capacity(L){let s=0;for(let c=0;c<COLS;c++)s+=capOf(L,c);return s;}

/* Solver: cards đưa vào chủ đề đang active luôn có lợi -> chỉ phân nhánh khi đưa thẻ xuống ô chờ. */
function solve(L,nodeCap){
  const T=L.topics, idx=new Map(T.map((t,i)=>[t.id,i])), need=T.map(t=>t.required);
  // Mã thẻ (số): topic + 100*kind + 1000*tham số.  topic 0..98 = chủ đề, 99 = không có trong level.
  //   kind 0 = thẻ thường/đã mở · 1 = bí ẩn còn khóa · 2 = băng (tham số = số còn lại) · 3 = khóa (tham số = màu)
  // Luật phải khớp elements.js / play.js.
  const tp=v=>{const x=v%100;return x===99?-1:x;}, kind=v=>Math.floor(v/100)%10, par=v=>Math.floor(v/1000);
  const keyOf=T.map(t=>hasKey(t)?lockIdx(t.key):-1);
  const cnt=T.map(()=>0), rem0=L.cols.map(col=>col.map(k=>{const i=idx.has(k.topic)?idx.get(k.topic):-1;if(i>=0)cnt[i]++;const b=i<0?99:i;
    if(k.element==='mystery')return b+100;if(k.element==='ice')return b+200+1000*iceLeft(k);if(k.element==='lock')return b+300+1000*lockIdx(k.color);return b;}));
  const scored=(rem,c,j)=>{neighborCells(c,j,cc=>rem[cc].length).forEach(([cc,jj])=>{if(kind(rem[cc][jj])===1)rem[cc][jj]=tp(rem[cc][jj])<0?99:tp(rem[cc][jj]);});};
  const tickIce=rem=>{for(let c=0;c<COLS;c++){const r=rem[c];for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++)if(kind(r[j])===2){const n=par(r[j])-1,b=r[j]%100;r[j]=n<=0?b:b+200+1000*n;}}};
  const openColor=(rem,col)=>{for(const r of rem)for(let j=0;j<r.length;j++)if(kind(r[j])===3&&par(r[j])===col)r[j]=r[j]%100;};
  const scoreTopic=(rem,prog,i)=>{prog[i]++;if(keyOf[i]>=0&&prog[i]===need[i])openColor(rem,keyOf[i]);};
  for(let i=0;i<T.length;i++) if(cnt[i]<need[i]) return {status:'invalid',nodes:0};
  const sumNeed=need.reduce((a,b)=>a+b,0), maxSlots=L.waitSlots;
  let nodes=0,aborted=false,visited=new Map(),lastUsed=0,lastSlotMoves=0,lastSwapMoves=0;
  const act=p=>{const a=[];for(let i=0;i<T.length&&a.length<MAX_ACTIVE;i++)if(p[i]<need[i])a.push(i);return a;};
  const done=p=>p.every((v,i)=>v>=need[i]);
  function dfs(rem,slots,prog,budget,used,slotMoves,swapMoves){
    if(++nodes>nodeCap){aborted=true;return false;}
    rem=rem.map(r=>r.slice());slots=slots.slice();prog=prog.slice();
    if(done(prog)){lastUsed=used;lastSlotMoves=slotMoves;lastSwapMoves=swapMoves;return true;}
    if(budget<=0)return false;
    const key=rem.map(r=>r.join(',')).join('|')+'#'+slots.slice().sort().join(',')+'#'+prog.join(',');
    const seen=visited.get(key);if(seen!==undefined&&seen>=budget)return false;visited.set(key,budget);
    const a=act(prog);
    // Score actions can look commutative, but card effects make their identity
    // important. The search below keeps every distinct legal action.
    // Do not prune legal choices by topic. Different cards in the same topic
    // can reveal mystery cards, tick ice, or unlock different locks, so every
    // distinct visible/slot card must remain searchable for correctness.
    const slotChoices=[];const seenSlots=new Set();
    for(let i=0;i<slots.length;i++)if(a.includes(slots[i])){
      const key=String(slots[i]);if(seenSlots.has(key))continue;seenSlots.add(key);slotChoices.push([slots[i],i]);
    }
    const boardChoices=[];
    for(let c=0;c<COLS;c++){
      const r=rem[c];
      for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++){
        const t=tp(r[j]);if(kind(r[j])!==0||!a.includes(t))continue;
        const score=neighborCells(c,j,cc=>rem[cc].length).filter(([cc,jj])=>kind(rem[cc][jj])===1).length;
        boardChoices.push({c,j,score});
      }
    }
    boardChoices.sort((x,y)=>y.score-x.score);
    for(const [t,i] of slotChoices){
      const nr=rem.map(r=>r.slice()),ns=slots.slice(),np=prog.slice();ns.splice(i,1);tickIce(nr);scoreTopic(nr,np,t);
      if(dfs(nr,ns,np,budget-1,used+1,slotMoves,swapMoves))return true;
      if(aborted)return false;
    }
    for(const pick of boardChoices){
      const nr=rem.map(x=>x.slice()),ns=slots.slice(),np=prog.slice();scored(nr,pick.c,pick.j);tickIce(nr);const t=tp(nr[pick.c].splice(pick.j,1)[0]);scoreTopic(nr,np,t);
      if(dfs(nr,ns,np,budget-1,used+1,slotMoves,swapMoves))return true;
      if(aborted)return false;
    }
    // Move a visible card to a free waiting slot.
    if(slots.length<maxSlots)for(let c=0;c<COLS;c++){
      const r=rem[c];
      for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++){
        if(kind(r[j])!==0)continue;
        const nr=rem.map(x=>x.slice());scored(nr,c,j);const t=tp(nr[c].splice(j,1)[0]);tickIce(nr);
        if(dfs(nr,slots.concat([t]),prog,budget-1,used+1,slotMoves+1,swapMoves))return true;
        if(aborted)return false;
      }
    }
    // Move a visible card onto an empty cell of ANOTHER column (cột đích có < VIS thẻ): thẻ vào ô trống thấp nhất của cột đích,
    // thẻ úp của cột nguồn rơi xuống. Để giới hạn số nhánh chỉ xét cột nguồn còn thẻ úp (mục đích của nước đi này).
    for(let c=0;c<COLS;c++){const r=rem[c];if(c===TCOL||r.length<=visOf(c))continue;
      for(let c2=0;c2<COLS;c2++){if(c2===c||c2===TCOL||rem[c2].length>=visOf(c2))continue;
        for(let j=r.length-visOf(c);j<r.length;j++){
          if(kind(r[j])!==0)continue;
          const nr=rem.map(x=>x.slice());scored(nr,c,j);tickIce(nr);const card=nr[c].splice(j,1)[0];nr[c2].unshift(card);
          if(dfs(nr,slots,prog,budget-1,used+1,slotMoves,swapMoves))return true;
          if(aborted)return false;
        }
      }
    }
    // Swap a visible card with the bottom card of the hidden stack in its column.
    for(let c=0;c<COLS;c++){const r=rem[c],hidden=Math.max(0,r.length-visOf(c));if(!hidden)continue;
      const top=hidden-1;
      for(let j=hidden;j<r.length;j++){
        if(kind(r[j])!==0)continue;
        const nr=rem.map(x=>x.slice());tickIce(nr);[nr[c][top],nr[c][j]]=[nr[c][j],nr[c][top]];
        if(dfs(nr,slots,prog,budget-1,used+1,slotMoves,swapMoves+1))return true;
        if(aborted)return false;
      }
    }
    return false;
  }

  const p0=T.map(()=>0);
  if(!dfs(rem0,[],p0,Math.max(64,sumNeed*3+maxSlots),0,0,0)) return {status:aborted?'unknown':'unsolvable',nodes};
  let best=lastUsed,exact=true;aborted=false;
  for(let k=0;k<best;k++){
    visited=new Map();
    if(dfs(rem0,[],p0,k,0,0,0)){best=lastUsed;break;}
    if(aborted){exact=false;break;}
  }
  return {status:'solved',slotMoves:lastSlotMoves,swapMoves:lastSwapMoves,minMoves:best,exact,nodes};
}
function distribute(pool,L){
  const caps=[...Array(COLS)].map((_,c)=>capOf(L,c)),total=caps.reduce((a,b)=>a+b,0),N=pool.length;
  const lens=caps.map(c=>Math.floor(N*c/total));let rest=N-lens.reduce((a,b)=>a+b,0);
  while(rest>0){const cand=lens.map((_,c)=>c).filter(c=>lens[c]<caps[c]);lens[cand[Math.floor(Math.random()*cand.length)]]++;rest--;}
  let p=0;return lens.map(n=>{const a=pool.slice(p,p+n);p+=n;return a;});
}
