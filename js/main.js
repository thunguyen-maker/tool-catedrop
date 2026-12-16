/* ================= wiring ================= */
function fullRender(){
  document.body.classList.toggle('playing',mode==='play');
  $('#tabEdit').className=mode==='edit'?'on':'';$('#tabPlay').className=mode==='play'?'on':'';
  renderLevels();renderSettings();renderTopics();renderPalette();renderStats();renderSolve();renderJSON();
  if(mode==='play')startPlay();else renderEditor();
}
$('#tabEdit').onclick=()=>{mode='edit';fullRender();};
$('#tabPlay').onclick=()=>{mode='play';fullRender();};
$('#toolBrush').onclick=()=>{tool='brush';renderPalette();};
$('#toolErase').onclick=()=>{tool='erase';renderPalette();};
$('#lvAdd').onclick=()=>{store.levels.push(newLevel('Level '+(store.levels.length+1)));store.cur=store.levels.length-1;lastSolve=null;save();fullRender();};
$('#lvDup').onclick=()=>{const c=clone(cur());c.name+=' (copy)';store.levels.splice(store.cur+1,0,c);store.cur++;lastSolve=null;save();fullRender();};
$('#btnExport').onclick=()=>download(`level_${String(store.cur+1).padStart(3,'0')}.json`,JSON.stringify(exportLevel(cur(),store.cur),null,2));
$('#btnExportAll').onclick=()=>download('levels.json',JSON.stringify({game:'card-sort',version:1,levels:store.levels.map(exportLevel)},null,2));
$('#btnImport').onclick=()=>$('#file').click();
$('#file').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{try{const d=JSON.parse(rd.result);const arr=Array.isArray(d)?d:Array.isArray(d.levels)?d.levels:[d];
    const ls=arr.map(importLevel);const first=store.levels.length;ls.forEach(l=>store.levels.push(l));store.cur=first;lastSolve=null;save();fullRender();toast(`Đã nhập ${ls.length} level`);}
    catch(err){toast('Lỗi nhập: '+err.message);}};rd.readAsText(f);e.target.value='';};
$('#jsonApply').onclick=()=>{try{const L=importLevel(JSON.parse($('#json').value));store.levels[store.cur]=L;lastSolve=null;save();$('#json').blur();fullRender();toast('Đã áp dụng JSON');}catch(err){toast('JSON lỗi: '+err.message);}};
$('#jsonCopy').onclick=()=>copyText($('#json').value);
$('#json').onblur=renderJSON;
$('#btnGen').onclick=()=>{
  const L=cur(),btn=$('#btnGen');btn.disabled=true;btn.textContent='⏳ Đang tạo…';
  setTimeout(()=>{
    const r=generateLevel(L,$('#genDiff').value,+$('#genMystery').value||0);btn.disabled=false;btn.textContent='🎲 Tạo ngẫu nhiên (đảm bảo giải được)';
    if(r.error)return toast(r.error);
    L.cols=r.cols;
    if(r.solve&&$('#genMoves').checked)L.moves=r.solve.minMoves+(+$('#genSlack').value||0);
    changed();lastSolve=r.solve;renderSettings();renderSolve();
    toast(r.solve?`Tạo xong (${r.tries} lần thử) · tối thiểu ${r.solve.minMoves} lượt`:'Không tìm được bố cục giải được – hãy thử lại hoặc giảm độ khó');
  },30);
};
$('#btnShuffle').onclick=()=>{const L=cur();const lens=L.cols.map(c=>c.length);const all=shuffle(L.cols.flat());let p=0;L.cols=lens.map(n=>{const a=all.slice(p,p+n);p+=n;return a;});changed();};
$('#btnClear').onclick=()=>{if(!confirm('Xóa toàn bộ thẻ trên bàn?'))return;cur().cols=[[],[],[],[],[]];changed();};

load();bindSettings();fullRender();
