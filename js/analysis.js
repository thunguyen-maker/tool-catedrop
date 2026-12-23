/* ================= Kết quả check + điểm độ khó =================
 * Kết quả lưu theo "dấu vân tay" của level (chủ đề, thẻ, ô chờ) nên chỉ check lại khi level thật sự đổi.
 * Đổi luật / solver / cách chấm: tăng SOLVER_VERSION trong solver.js, kết quả cũ tự bị bỏ. */
const ANALYSIS_DB='catedrop-level-analysis-v2',PENDING_ANALYSIS={score:null,tier:'',status:'pending',solve:null};
const analysisResults=new Map(),fingerprints=new WeakMap();
let analysisDbPromise=null,analysisDb=null;
function loadAnalysisDb(){
  if(analysisDbPromise)return analysisDbPromise;
  if(typeof indexedDB==='undefined')return Promise.resolve(false);
  return analysisDbPromise=new Promise(resolve=>{
    // Bộ nhớ đệm của bản cũ: chấm theo luật cũ, không dùng lại được
    try{indexedDB.deleteDatabase('catedrop-level-analysis-v1');localStorage.removeItem('catedrop-level-analysis-v4');}catch(e){}
    let req;try{req=indexedDB.open(ANALYSIS_DB,1);}catch(e){return resolve(false);}
    req.onupgradeneeded=()=>req.result.createObjectStore('results',{keyPath:'fp'});
    req.onerror=()=>resolve(false);
    req.onsuccess=()=>{
      analysisDb=req.result;const store=analysisDb.transaction('results','readwrite').objectStore('results'),get=store.getAll();
      get.onerror=()=>resolve(false);
      get.onsuccess=()=>{get.result.forEach(row=>{if(row.version!==SOLVER_VERSION)store.delete(row.fp);else if(!analysisResults.has(row.fp))analysisResults.set(row.fp,row.result);});resolve(true);};
    };
  });
}
function analysisFingerprint(L){
  if(fingerprints.has(L))return fingerprints.get(L);
  // moves không nằm trong này: solver tìm số lượt tối thiểu, giao diện tự so với moves.
  const raw=JSON.stringify([L.waitSlots,L.topics.map(t=>[t.id,t.required,t.key]),L.cols.map(col=>col.map(k=>[k.topic,k.element,k.count,k.color]))]);
  let h=2166136261,g=5381;for(let i=0;i<raw.length;i++){const x=raw.charCodeAt(i);h=Math.imul(h^x,16777619);g=Math.imul(g,33)^x;}
  const fp=(h>>>0).toString(16)+'-'+(g>>>0).toString(16)+'-'+raw.length;fingerprints.set(L,fp);return fp;
}
function invalidateAnalysis(L=cur()){if(L)fingerprints.delete(L);}
function analysisOf(L){return analysisResults.get(analysisFingerprint(L))||PENDING_ANALYSIS;}
function saveAnalysis(fp,result){
  analysisResults.set(fp,result);
  loadAnalysisDb().then(()=>{if(analysisDb)try{analysisDb.transaction('results','readwrite').objectStore('results').put({fp,version:SOLVER_VERSION,result});}catch(e){console.warn('analysis db',e);}});
}

/* Điểm 0-100, chỉ phụ thuộc chính level đó:
 *  45 = tỉ lệ người chơi mô phỏng bị thua · 15 = họ kẹt sớm tới đâu · 40 = số lượt phải đi vòng so với số thẻ (8% trở lên là tối đa). */
function difficultyScore(r,sim){
  const detour=Math.min(1,Math.max(0,r.minMoves/Math.max(1,r.lowerBound)-1)/.08);
  return Math.round(45*(1-sim.clear)+15*(1-sim.progress)+40*detour);
}
function tierFor(score){return score<20?'Dễ':score<45?'Vừa':score<70?'Khó':'Rất khó';}
function analysisResult({solve:r,sim}){
  if(r.status!=='solved'||!sim)return {score:null,tier:'',status:r.status==='unknown'?'estimated':r.status,solve:r};
  const score=difficultyScore(r,sim);return {score,tier:tierFor(score),status:'solved',solve:r,sim};
}

/* ---- chạy solver ở luồng nền để không treo giao diện ---- */
function checkLevel(L){const r=solve(L,{nodes:300000,beam:30});return {solve:r,sim:r.status==='solved'?simulatePlay(L):null};}
let checkWorkerUrl=null;
function checkWorker(){
  // Tạo từ mã nguồn đang chạy: dùng được cả khi mở file:// và trong bản gộp dist/
  if(!checkWorkerUrl)checkWorkerUrl=URL.createObjectURL(new Blob([
    `const COLS=${COLS},VIS=${VIS},TCOL=${TCOL},MAX_ACTIVE=${MAX_ACTIVE},LOCK_COLORS={length:${LOCK_COLORS.length}};`,
    `const visOf=${visOf},lockIdx=${lockIdx},iceLeft=${iceLeft},hasKey=${hasKey};`,
    [neighborCells,makeModel,solve,simulatePlay,checkLevel].join('\n'),
    ';onmessage=e=>postMessage(checkLevel(e.data));'],{type:'text/javascript'}));
  return new Worker(checkWorkerUrl);
}
/* Check 1 level, gọi done(kết quả) khi xong. Trả về hàm hủy. */
function startCheck(L,done){
  let w=null,over=false;const input={waitSlots:L.waitSlots,hiddenRows:L.hiddenRows,topics:clone(L.topics),cols:clone(L.cols)};
  const finish=out=>{if(over)return;over=true;if(w)w.terminate();done(out);};
  const inline=()=>setTimeout(()=>{if(over)return;let out;try{out=checkLevel(input);}catch(e){out={solve:{status:'unknown',nodes:0,path:[],error:e.message},sim:null};}finish(out);},20);
  try{w=checkWorker();w.onmessage=e=>finish(e.data);w.onerror=e=>{e.preventDefault();w.terminate();w=null;console.warn('check worker',e.message);inline();};w.postMessage(input);}
  catch(e){w=null;inline();}
  return ()=>{over=true;if(w)w.terminate();};
}
function renderLevelProgress(){
  const list=$('#levelProgressList'),summary=$('#levelProgressSummary');if(!list)return;
  const total=store.levels.length,done=store.levels.filter(L=>levelDifficulty(L).status!=='pending').length;
  const unknown=store.levels.filter(L=>levelDifficulty(L).status==='estimated').length;
  if(summary)summary.textContent=`Đã check ${done}/${total} level · ${unknown} level chưa kết luận chắc chắn · mở lại sẽ dùng kết quả đã lưu.`;
  list.innerHTML='';
  store.levels.forEach((L,i)=>{
    const d=levelDifficulty(L),theme=levelPrimaryTheme(L),row=el('div','level-progress-row'+(i===store.cur?' current':''));
    const cls=difficultyClass(d);
    const status=d.status==='solved'?'✓ Đã check':d.status==='estimated'?'⚠ Chưa kết luận':d.status==='unsolvable'?'✗ Không giải được':d.status==='invalid'?'✗ Thiếu thẻ':'⏳ Chưa check';
    row.innerHTML=`<span class="pnum">${i+1}</span><span class="pname" title="${esc(L.name)}">${esc(L.name)}</span><span class="progress-theme">${esc(theme.name)}</span><span class="progress-diff ${cls}">${esc(difficultyLabel(d))}</span><span class="progress-status ${cls}">${status}</span>`;
    row.onclick=()=>{switchLevel(i);if($('#levelProgressDialog')?.open)$('#levelProgressDialog').close();};list.append(row);
  });
}
let analysisRun=0,analysisStops=[];
function scheduleAnalysis(){
  const run=++analysisRun;analysisStops.forEach(stop=>stop());analysisStops=[];
  const todo=store.levels.filter(L=>analysisOf(L).status==='pending');
  const next=()=>{
    if(run!==analysisRun)return;
    const L=todo.shift();if(!L)return;
    const fp=analysisFingerprint(L);if(analysisResults.has(fp))return next();
    const stop=startCheck(L,out=>{
      analysisStops=analysisStops.filter(x=>x!==stop);saveAnalysis(fp,analysisResult(out));
      if(cur()===L)renderSolve();
      renderLevels();renderLevelProgress();next();
    });
    analysisStops.push(stop);
  };
  for(let k=clamp(Math.floor((navigator.hardwareConcurrency||2)/2),1,4);k>0;k--)next();
}
