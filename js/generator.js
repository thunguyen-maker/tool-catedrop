/* ================= generator ================= */
function generateLevel(L,diff,mysteryCount){
  mysteryCount=mysteryCount|0;
  const pool=[],used=new Set();
  // Mỗi icon chỉ xuất hiện 1 lần trong cả level -> cần đủ icon khác nhau cho từng chủ đề
  for(const t of L.topics){
    const cat=catById(t.id);const icons=shuffle(((cat&&cat.icons)||[]).filter(i=>!used.has(i)));
    if(icons.length<t.required)return{error:`Chủ đề "${t.name}" cần ${t.required} icon khác nhau nhưng thư viện chỉ có ${icons.length}. Hãy thêm icon (Quản lý chủ đề / icon) hoặc giảm số thẻ yêu cầu.`};
    for(let k=0;k<t.required;k++){used.add(icons[k]);pool.push({topic:t.id,icon:icons[k]});}
  }
  const cap=capacity(L);
  if(pool.length>cap)return{error:`Cần ${pool.length} thẻ nhưng bàn chỉ chứa ${cap}. Tăng số hàng bài úp hoặc giảm số lượng yêu cầu.`};
  const[lo,hi]={exact:[0,0],easy:[0,2],normal:[3,5],hard:[6,99]}[diff]||[0,99];
  let best=null,bestD=1e9,tries=0,fallback=null;const t0=performance.now();
  while(performance.now()-t0<2500&&tries<800){
    tries++;
    const cols=distribute(shuffle(pool.map(k=>({...k}))),L);fallback=cols;
    // rải thẻ bí ẩn ngẫu nhiên (ưu tiên ra nhiều vị trí khác nhau); solver sẽ loại bố cục không giải được
    shuffle(cols.flat()).slice(0,Math.min(mysteryCount,pool.length)).forEach(k=>k.element='mystery');
    const quick=solve({...L,cols},{nodes:15000,improve:false});   // sàng lọc nhanh, bố cục nào giải được mới rút ngắn lời giải
    if(quick.status!=='solved')continue;
    const r=quick.exact?quick:solve({...L,cols},{nodes:15000,beam:10});
    const d=r.slotMoves<lo?lo-r.slotMoves:r.slotMoves>hi?r.slotMoves-hi:0;
    if(d<bestD){bestD=d;best={cols,solve:r};}
    if(d===0)break;
  }
  if(best)return{cols:best.cols,solve:best.solve,tries,exact:bestD===0};
  return{cols:fallback,solve:null,tries};
}
