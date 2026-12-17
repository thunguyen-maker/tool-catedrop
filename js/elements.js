/* ================= ELEMENTS =================
 * Các "element" đặc biệt gắn lên 1 lá bài. Mỗi thẻ trong level có thể có thêm  { "element": "<id>" }.
 * File này là nơi duy nhất khai báo element -> muốn thêm element mới, thêm 1 mục vào ELEMENTS
 * (rồi nếu luật của nó ảnh hưởng tới việc giải level thì sửa solver.js cho khớp).
 *
 * Hiện có:
 *   mystery  – Thẻ bí ẩn "?": hiện thẻ đen có dấu ?, không thấy icon, không kéo được.
 *              Chỉ mở ra (thành thẻ thường) khi người chơi kéo ĐÚNG một lá bài KỀ SÁT nó
 *              (trên / dưới / trái / phải, không tính chéo) vào đúng chủ đề.
 *
 * Trường của mỗi element:
 *   name, badge      : tên + biểu tượng hiển thị trong editor
 *   locked(card)     : true => thẻ đang bị khóa (không kéo được, ẩn icon)
 *   faceHtml(card)   : HTML mặt thẻ khi đang khóa (màn chơi)
 *   revealOnNeighborScored : true => mở khóa khi thẻ kề bên được xếp đúng chủ đề
 */
const ELEMENTS={
  mystery:{
    id:'mystery',name:'Thẻ bí ẩn',badge:'❓',
    desc:'Thẻ đen "?" – chỉ lật khi kéo đúng 1 lá kề sát (trên/dưới/trái/phải) vào chủ đề.',
    locked:card=>!card.revealed,
    faceHtml:()=>'<span class="qmark">?</span>',
    revealOnNeighborScored:true
  }
};

const elementOf=card=>card&&card.element&&ELEMENTS[card.element]||null;
function isLocked(card){const d=elementOf(card);return !!(d&&d.locked(card));}
function cardFaceHtml(card){const d=elementOf(card);return d&&d.locked(card)?d.faceHtml(card):`<span class="ic">${iconHtml(card.icon)}</span>`;}
function cardOut(k){const o={topic:k.topic,icon:k.icon};if(elementOf(k))o.element=k.element;return o;}   // dùng khi xuất JSON
function cardIn(x){const o={topic:String(x.topic),icon:String(x.icon)};if(x.element&&ELEMENTS[x.element])o.element=x.element;return o;} // dùng khi nhập JSON

/* Các ô KỀ SÁT (trên/dưới/trái/phải) của thẻ ở cột c, chỉ số j (trong mảng cột, trên->dưới),
 * trong vùng nhìn thấy. len(c) = số thẻ của cột c. Dùng chung cho màn chơi và solver.
 * Cột chủ đề (TCOL) nằm giữa nên cột 1 và cột 3 KHÔNG kề nhau. */
function neighborCells(c,j,len){
  const n=len(c);if(j<0||j>=n||j<n-VIS)return[];
  const v=VIS-1-(n-1-j),out=[];
  if(j-1>=n-VIS&&j-1>=0)out.push([c,j-1]);
  if(j+1<n)out.push([c,j+1]);
  [c-1,c+1].forEach(cc=>{
    if(cc<0||cc>=COLS||cc===TCOL)return;
    const nn=len(cc),jj=nn-1-(VIS-1-v);
    if(jj>=0&&jj<nn&&jj>=nn-VIS)out.push([cc,jj]);
  });
  return out;
}

/* ---- UI chọn element trong editor ---- */
function renderElementPicker(){
  const box=$('#elemRow');if(!box)return;box.innerHTML='';
  const mk=(id,label,title)=>{const b=el('button','sm'+((brush.element||'')===id?' on':''),label);b.title=title||'';
    b.onclick=()=>{brush.element=id||'';renderPalette();};box.append(b);};
  mk('','Thẻ thường','Đặt thẻ bình thường');
  Object.values(ELEMENTS).forEach(d=>mk(d.id,`${d.badge} ${d.name}`,d.desc));
  const m=el('button','sm'+(tool==='mark'?' on':''),'🏷 Gắn/gỡ lên thẻ có sẵn');
  m.title='Click vào thẻ đã đặt để gắn element đang chọn (hoặc gỡ nếu đã có)';
  m.onclick=()=>{tool=tool==='mark'?'brush':'mark';renderPalette();};box.append(m);
}
