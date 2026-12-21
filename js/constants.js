/* ================= constants ================= */
const COLS=5, VIS=4, TOPIC_ROWS=3, TCOL=2, MAX_ACTIVE=3;
// Cột chủ đề (TCOL) KHÔNG chứa thẻ icon nào (cả thẻ úp lẫn thẻ ngửa) -> 0 hàng thẻ.
const visOf=c=>c===TCOL?0:VIS;      // số hàng thẻ nhìn thấy của mỗi cột
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Icon dạng ảnh: "img:<nhóm>/<số>" -> ảnh tương ứng trong thư mục Art của bộ level. */
// Ảnh thẻ chỉ được nạp từ thư mục Art khi nhập bộ level.
const PACK_ART={};
function iconHtml(ic,art){
  ic=String(ic==null?'':ic);
  const key=ic.startsWith('img:')?ic.slice(4):'';
  const raw=key?(PACK_ART[key]||art||(typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[key])):art;
  const src=raw&&String(raw).startsWith('Art/')?((location.pathname.includes('/dist/')?'../':'')+raw):raw;
  if(src)return '<img class="aimg" draggable="false" alt="" src="'+src+'">';
  if(key)return '<b class="noimg">'+esc(key.split('/')[1]||'?')+'</b>';
  return esc(ic);
}
