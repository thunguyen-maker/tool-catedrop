const analysisCache=new WeakMap();
const ANALYSIS_LS='catedrop-level-analysis-v1';
function analysisFingerprint(L){return JSON.stringify({moves:L.moves,waitSlots:L.waitSlots,adSlots:L.adSlots,hiddenRows:L.hiddenRows,topics:L.topics,cols:L.cols});}
function readAnalysisStore(){try{return JSON.parse(localStorage.getItem(ANALYSIS_LS)||'{}');}catch(e){return {};}}
function writeAnalysisStore(x){try{localStorage.setItem(ANALYSIS_LS,JSON.stringify(x));}catch(e){}}
function hydrateAnalysis(L){const fp=analysisFingerprint(L);if(L._analysis&&L._analysis.fingerprint===fp)return L._analysis;const a=readAnalysisStore()[fp];if(a){L._analysis=a;return a;}return null;}
function persistAnalysis(L,a){const fp=analysisFingerprint(L),out={...a,fingerprint:fp};L._analysis=out;const all=readAnalysisStore();all[fp]=out;writeAnalysisStore(all);return out;}
function invalidateAnalysis(L=cur()){if(!L)return;delete L._analysis;if(typeof analysisCache!=='undefined')analysisCache.delete(L);}

function analysisBounds(){
  const vals=store.levels.map(L=>({cards:L.cols.flat().length,hidden:L.cols.reduce((n,c,i)=>n+(i===TCOL?0:Math.max(0,c.length-visOf(i))),0)}));
  const range=k=>{const a=vals.map(x=>x[k]);return [Math.min(...a,0),Math.max(...a,1)];};return {cards:range('cards'),hidden:range('hidden')};
}
function norm(v,r){return r[1]===r[0]?0.5:(v-r[0])/(r[1]-r[0]);}
function tierFor(score){return score<30?'Dễ':score<55?'Vừa':score<78?'Khó':'Rất khó';}
function heuristicAnalysis(L){
  const cards=L.cols.flat().length,hidden=L.cols.reduce((n,c,i)=>n+(i===TCOL?0:Math.max(0,c.length-visOf(i))),0),g=L.cols.flat().filter(k=>k.element).length,b=analysisBounds();
  const score=Math.max(1,Math.min(100,Math.round(8+norm(cards,b.cards)*48+norm(hidden,b.hidden)*28+Math.min(10,g*2)+(5-L.waitSlots)*2)));
  return {score,tier:tierFor(score),status:'pending',solve:null};
}
function solvedScore(L,r,base){
  if(!r||r.status!=='solved')return base.score;
  const cards=Math.max(1,L.cols.flat().length),pathRatio=Math.max(0,r.minMoves/cards-1),solutionPart=Math.min(18,pathRatio*55),searchPart=Math.min(16,Math.log10(Math.max(1,r.nodes||0))*4);
  return Math.max(1,Math.min(100,Math.round(base.score+solutionPart+searchPart)));
}
function analysisOf(L){const saved=hydrateAnalysis(L);return saved||analysisCache.get(L)||heuristicAnalysis(L);}

function engineCell(k){
  const x={t:'card',c:k.topic,v:((k.icon||'').split('/')[1]|0)};
  if(k.element==='mystery')x.g={type:'question'};
  else if(k.element==='ice')x.g={type:'ice',n:iceLeft(k)};
  else if(k.element==='lock')x.g={type:'lock',color:lockIdx(k.color)};
  return x;
}
function engineLevel(L){
  const rows=VIS,board=Array.from({length:COLS},()=>Array.from({length:rows},()=>({t:'empty'}))),reserve=Array.from({length:COLS},()=>[]),cats=[];
  L.topics.forEach((t,i)=>{cats.push({key:t.id,name:t.name,cap:t.required});const x={t:'cat',c:t.id,n:0};if(hasKey(t))x.g={type:'key',color:lockIdx(t.key)};if(i<TOPIC_ROWS)board[TCOL][i]=x;else reserve[TCOL].push(x);});
  for(let c=0;c<COLS;c++)if(c!==TCOL){const col=L.cols[c],hidden=Math.max(0,col.length-visOf(c)),visible=col.slice(hidden);reserve[c]=col.slice(0,hidden).map(engineCell);for(let r=0;r<rows;r++)if(visible[r])board[c][r]=engineCell(visible[r]);}
  return {schema:'catdrop-level/1',cols:COLS,rows,board,reserve,dams:Array(COLS).fill(0),moves:L.moves,moveWarn:10,holding:{slots:L.waitSlots+L.adSlots,locked:L.adSlots},rules:{moveLimit:true,autoGather:true},categories:cats};
}
function fallbackEngineSolve(L){
  if(typeof CD==='undefined'||!CD.solve||!CD.createState)return null;
  try{const r=CD.solve(CD.createState(engineLevel(L)),{nodes:200000,ms:2500});return r.solvable?{status:'solved',minMoves:r.length||0,slotMoves:0,nodes:r.nodes||0,exact:!r.aborted,approximateEngine:true}:{status:r.aborted?'unknown':'unsolvable',nodes:r.nodes||0};}catch(e){return null;}
}

let analysisRun=0;
function scheduleAnalysis(){
  const run=++analysisRun,list=store.levels.slice(),caps=[5000,50000,250000];let i=0;
  // Hiện điểm nền cho toàn bộ 200 level ngay lập tức; solver sẽ cập nhật dần từng level.
  list.forEach(L=>{const saved=hydrateAnalysis(L);if(saved)analysisCache.set(L,saved);else if(!analysisCache.has(L))analysisCache.set(L,heuristicAnalysis(L));});
  renderLevels();
  const step=()=>{
    if(run!==analysisRun)return;
    if(i>=list.length)return;
    const L=list[i++],cached=analysisCache.get(L);if(cached&&cached.status!=='pending'){setTimeout(step,0);return;}let r={status:'unknown',nodes:0};for(const cap of caps){try{r=solve(L,cap);}catch(e){r={status:'unknown',nodes:0};}if(r.status!=='unknown')break;}if(r.status==='unknown'){const er=fallbackEngineSolve(L);if(er)r=er;}
    const base=analysisCache.get(L)||heuristicAnalysis(L),score=solvedScore(L,r,base);
    const status=r.status==='unknown'?'estimated':r.status, result={score,tier:tierFor(score),status,solve:r};
    analysisCache.set(L,persistAnalysis(L,result));
    if(cur()===L){lastSolve=r;renderSolve();}
    renderLevels();
    setTimeout(step,35);
  };
  setTimeout(step,30);
}
