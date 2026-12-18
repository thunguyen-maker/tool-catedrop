const analysisCache=new WeakMap();
function heuristicAnalysis(L){
  const cards=L.cols.flat().length,hidden=L.cols.reduce((n,c,i)=>n+(i===TCOL?0:Math.max(0,c.length-visOf(i))),0),g=L.cols.flat().filter(k=>k.element).length;
  const score=Math.max(1,Math.min(100,Math.round(cards*.75+hidden*1.8+g*3+(5-L.waitSlots)*4)));
  return {score,tier:score<35?'Dễ':score<65?'Vừa':score<85?'Khó':'Rất khó',status:'pending',solve:null};
}
function analysisOf(L){return analysisCache.get(L)||heuristicAnalysis(L);}
function scheduleAnalysis(){
  const list=store.levels.slice(),cap=7000;let i=0;
  const step=()=>{
    const batch=Math.min(2,list.length-i);
    for(let n=0;n<batch;n++){const L=list[i++];if(analysisCache.has(L))continue;const base=heuristicAnalysis(L);let r;try{r=solve(L,cap);}catch(e){r={status:'unknown',nodes:0};}
      let score=base.score,tier=base.tier;
      if(r.status==='solved'){score=Math.max(score,Math.min(100,Math.round(18+r.minMoves*.72+base.score*.35)));tier=score<35?'Dễ':score<65?'Vừa':score<85?'Khó':'Rất khó';}
      analysisCache.set(L,{score,tier,status:r.status,solve:r});
      if(cur()===L){lastSolve=r;renderSolve();}
    }
    renderLevels();
    if(i<list.length)setTimeout(step,30);
  };
  setTimeout(step,20);
}
