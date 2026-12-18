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
function scheduleAnalysis(){
  const list=store.levels.slice(),cap=7000;let i=0;
  const step=()=>{
    const batch=Math.min(2,list.length-i);
    for(let n=0;n<batch;n++){const L=list[i++];if(analysisCache.has(L))continue;const base=heuristicAnalysis(L);let r;try{r=solve(L,cap);}catch(e){r={status:'unknown',nodes:0};}
      const score=solvedScore(L,r,base),tier=tierFor(score);
      analysisCache.set(L,{score,tier,status:r.status,solve:r});
      if(cur()===L){lastSolve=r;renderSolve();}
    }
    renderLevels();
    if(i<list.length)setTimeout(step,30);
  };
  setTimeout(step,20);
}
