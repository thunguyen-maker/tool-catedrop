/* ================= constants ================= */
const COLS=5, VIS=4, TOPIC_ROWS=3, TCOL=2, MAX_ACTIVE=3;
// Cột chủ đề (TCOL) KHÔNG chứa thẻ icon nào (cả thẻ úp lẫn thẻ ngửa) -> 0 hàng thẻ.
const visOf=c=>c===TCOL?0:VIS;      // số hàng thẻ nhìn thấy của mỗi cột
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Icon dạng ảnh: "img:<nhóm>/<số>" -> assets/cards/<nhóm>/<số>.webp (ảnh thẻ của game Catedrop). Icon khác = emoji/text. */
const ART_BASE=(location.pathname.includes('/dist/')?'../':'')+'assets/cards/';
function iconHtml(ic){ic=String(ic==null?'':ic);
  if(ic.startsWith('img:'))return '<img class="aimg" draggable="false" alt="" src="'+((typeof store!=='undefined'&&store.art&&store.art[ic.slice(4)])||ART_BASE+ic.slice(4)+'.webp')+'" onerror="this.replaceWith(Object.assign(document.createElement(\'b\'),{className:\'noimg\',textContent:\''+ic.slice(4).split('/')[1]+'\'}))">';
  return esc(ic);}
