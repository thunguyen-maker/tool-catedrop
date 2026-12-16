function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function capOf(L,c){return c===TCOL?0:L.hiddenRows+visOf(c);}
function capacity(L){let s=0;for(let c=0;c<COLS;c++)s+=capOf(L,c);return s;}

/* Solver: cards đưa vào chủ đề đang active luôn có lợi -> chỉ phân nhánh khi đưa thẻ xuống ô chờ. */
function solve(L,nodeCap){
  const T=L.topics, idx=new Map(T.map((t,i)=>[t.id,i])), need=T.map(t=>t.required);
  // Mã thẻ: i = chủ đề i (thẻ thường/đã mở) · i+MYS = thẻ bí ẩn còn khóa · -1 = chủ đề không có trong level
  const MYS=100;
  const cnt=T.map(()=>0), rem0=L.cols.map(col=>col.map(k=>{const i=idx.has(k.topic)?idx.get(k.topic):-1;if(i>=0)cnt[i]++;return i>=0&&k.element==='mystery'?i+MYS:i;}));
  // Thẻ bí ẩn mở khi thẻ KỀ SÁT được xếp vào chủ đề (phải khớp luật trong elements.js / play.js)
  const scored=(rem,c,j)=>{neighborCells(c,j,cc=>rem[cc].length).forEach(([cc,jj])=>{if(rem[cc][jj]>=MYS)rem[cc][jj]-=MYS;});};
  for(let i=0;i<T.length;i++) if(cnt[i]<need[i]) return {status:'invalid',nodes:0};
  const sumNeed=need.reduce((a,b)=>a+b,0), maxSlots=L.waitSlots;
  let nodes=0,aborted=false,visited=new Map(),lastUsed=0;
  const act=p=>{const a=[];for(let i=0;i<T.length&&a.length<MAX_ACTIVE;i++)if(p[i]<need[i])a.push(i);return a;};
  const done=p=>p.every((v,i)=>v>=need[i]);
  function dfs(rem,slots,prog,budget,used){
    if(++nodes>nodeCap){aborted=true;return false;}
    rem=rem.map(r=>r.slice());slots=slots.slice();prog=prog.slice();
    let again=true;
    while(again){
      again=false;const a=act(prog);
      for(let i=0;i<slots.length;i++)if(a.includes(slots[i])){prog[slots[i]]++;slots.splice(i,1);again=true;break;}
      if(again)continue;
      for(let c=0;c<COLS&&!again;c++){const r=rem[c];for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++)if(a.includes(r[j])){prog[r[j]]++;scored(rem,c,j);r.splice(j,1);again=true;break;}}
    }
    if(done(prog)){lastUsed=used;return true;}
    if(budget<=0||slots.length>=maxSlots)return false;
    const key=rem.map(r=>r.join(',')).join('|')+'#'+slots.slice().sort().join(',');
    const seen=visited.get(key);if(seen!==undefined&&seen>=budget)return false;visited.set(key,budget);
    for(let c=0;c<COLS;c++){const r=rem[c];
      for(let j=Math.max(0,r.length-visOf(c));j<r.length;j++){
        if(r[j]>=MYS)continue;   // thẻ bí ẩn chưa mở: không kéo được
        const nr=rem.map(x=>x.slice());const t=nr[c].splice(j,1)[0];
        if(dfs(nr,slots.concat([t]),prog,budget-1,used+1))return true;
        if(aborted)return false;
      }}
    return false;
  }
  const p0=T.map(()=>0);
  if(!dfs(rem0,[],p0,Infinity,0)) return {status:aborted?'unknown':'unsolvable',nodes};
  let best=lastUsed,exact=true;aborted=false;
  for(let k=0;k<best;k++){
    visited=new Map();
    if(dfs(rem0,[],p0,k,0)){best=lastUsed;break;}
    if(aborted){exact=false;break;}
  }
  return {status:'solved',slotMoves:best,minMoves:sumNeed+best,exact,nodes};
}
function distribute(pool,L){
  const caps=[...Array(COLS)].map((_,c)=>capOf(L,c)),total=caps.reduce((a,b)=>a+b,0),N=pool.length;
  const lens=caps.map(c=>Math.floor(N*c/total));let rest=N-lens.reduce((a,b)=>a+b,0);
  while(rest>0){const cand=lens.map((_,c)=>c).filter(c=>lens[c]<caps[c]);lens[cand[Math.floor(Math.random()*cand.length)]]++;rest--;}
  let p=0;return lens.map(n=>{const a=pool.slice(p,p+n);p+=n;return a;});
}
