const analysisCache=new WeakMap();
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
function analysisOf(L){return analysisCache.get(L)||heuristicAnalysis(L);}
let analysisRun=0;
function scheduleAnalysis(){
  const run=++analysisRun,list=store.levels.slice(),caps=[5000,50000,250000];let i=0;
  // Hiện điểm nền cho toàn bộ 200 level ngay lập tức; solver sẽ cập nhật dần từng level.
  list.forEach(L=>{if(!analysisCache.has(L))analysisCache.set(L,heuristicAnalysis(L));});
  renderLevels();
  const step=()=>{
    if(run!==analysisRun)return;
    if(i>=list.length)return;
    const L=list[i++];let r={status:'unknown',nodes:0};for(const cap of caps){try{r=solve(L,cap);}catch(e){r={status:'unknown',nodes:0};}if(r.status!=='unknown')break;}
    const base=analysisCache.get(L)||heuristicAnalysis(L),score=solvedScore(L,r,base);
    analysisCache.set(L,{score,tier:tierFor(score),status:r.status,solve:r});
    if(cur()===L){lastSolve=r;renderSolve();}
    renderLevels();
    setTimeout(step,35);
  };
  setTimeout(step,30);
}
