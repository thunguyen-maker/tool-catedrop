/* ================= ELEMENTS (gimmick) =================
 * Các "element" đặc biệt gắn lên 1 lá bài: { "element": "<id>", ...tham số }.
 * File này là nơi duy nhất khai báo element -> muốn thêm element mới, thêm 1 mục vào ELEMENTS
 * (rồi nếu luật của nó ảnh hưởng tới việc giải level thì sửa solver.js cho khớp).
 *
 * Luật lấy theo game gốc (GDD sheet Element + metadata GimmickType/BoardVM + video hướng dẫn):
 *   mystery – Thẻ bí ẩn "?" (flag=1): thẻ đen, không kéo được. Lật khi một thẻ KỀ SÁT (trên/dưới/trái/phải)
 *             rời khỏi chỗ: vào chủ đề, xuống ô chờ hoặc sang cột khác. Swap với bài úp không tính.
 *   ice     – Băng (flag=2, extra = số đếm): thẻ phủ băng có số, không kéo được. Mỗi lượt di chuyển
 *             (thẻ vào chủ đề hoặc xuống ô chờ) giảm 1 trên MỌI thẻ băng đang nằm trên bàn;
 *             về 0 băng vỡ thành 4 mảnh và thẻ dùng được.        JSON: { "element":"ice", "count":3 }
 *   lock    – Khóa (flag=3, extra = màu): thẻ bị xích + ổ khóa màu, không kéo được. Mở khi chủ đề mang
 *             CHÌA cùng màu được hoàn thành: chìa bay tới mọi ổ cùng màu (kể cả thẻ còn úp), xích rơi.
 *             Ổ không còn chìa nào cùng màu (chủ đề mang chìa đã xong / không có) tự mở để tránh kẹt.
 *                                                                  JSON: { "element":"lock", "color":0 }
 *   Chìa (Key, flag=4 trên ô collector) gắn lên CHỦ ĐỀ:            JSON topic: { ..., "key":0 }
 *
 * Trạng thái lúc chơi (không xuất ra JSON): revealed (mystery), n (số băng còn lại), open (đã mở khóa).
 */
const GIM_BASE=(location.pathname.includes('/dist/')?'../':'')+'assets/gimmick/';
const gimg=(f,cls,extra)=>`<img class="${cls}" draggable="false" alt="" src="${GIM_BASE}${f}.png"${extra||''}>`;
// Màu ổ khóa / chìa theo colorId (bảng màu thật nằm trên server – GimmickColor; đây là bảng mô phỏng)
const LOCK_COLORS=[['Đỏ','#ff4d4d'],['Xanh dương','#3f86ff'],['Xanh lá','#2fbf55'],['Vàng','#ffc21a'],['Tím','#a35cff'],['Cam','#ff8a1f'],['Hồng','#ff5fb4'],['Ngọc','#1fc7c7']];
const lockIdx=i=>((i|0)%LOCK_COLORS.length+LOCK_COLORS.length)%LOCK_COLORS.length;
const lockHex=i=>LOCK_COLORS[lockIdx(i)][1];
const lockName=i=>LOCK_COLORS[lockIdx(i)][0];
const tint=i=>` style="filter:url(#gk${lockIdx(i)})"`;     // sprite trắng nhân với màu (giữ bóng đổ), chạy được cả khi mở file://
(function(){
  const hx=h=>[1,3,5].map(k=>(parseInt(h.substr(k,2),16)/255).toFixed(3));
  const svg=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${LOCK_COLORS.map((c,i)=>{const[r,g,b]=hx(c[1]);
    return `<filter id="gk${i}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0"/></filter>`;}).join('')}</defs></svg>`;
  const put=()=>document.body.insertAdjacentHTML('afterbegin',svg);
  if(document.body)put();else document.addEventListener('DOMContentLoaded',put);
})();
const iceLeft=k=>k.n!==undefined?k.n:Math.max(1,k.count|0||3);

const ELEMENTS={
  mystery:{
    id:'mystery',name:'Thẻ bí ẩn',badge:'❓',flag:1,
    desc:'Thẻ đen "?" – không kéo được, tự lật khi một lá kề sát (trên/dưới/trái/phải) được di chuyển đi.',
    locked:k=>!k.revealed,
    face:(k,locked)=>locked?'<span class="qmark">?</span>':null,
    revealOnNeighborMoved:true
  },
  ice:{
    id:'ice',name:'Băng',badge:'🧊',flag:2,
    desc:'Thẻ phủ băng có số. Mỗi lượt di chuyển giảm 1 trên mọi thẻ băng trên bàn; về 0 băng vỡ, thẻ dùng được.',
    param:{key:'count',label:'Số lượt',def:3,min:1,max:30},
    locked:k=>iceLeft(k)>0,
    overlay:k=>gimg('ice','g-ice')+`<span class="g-cnt">${iceLeft(k)}</span>`,
    badgeText:k=>'🧊'+iceLeft(k)
  },
  lock:{
    id:'lock',name:'Khóa',badge:'🔒',flag:3,
    desc:'Thẻ bị xích + ổ khóa màu. Mở khi hoàn thành chủ đề mang chìa cùng màu (gắn chìa ở bảng Chủ đề).',
    param:{key:'color',label:'Màu',def:0,colors:true},
    locked:k=>!k.open,
    overlay:k=>gimg('lock_chain','g-chain')+gimg('lock','g-lock',tint(k.color)),
    badgeStyle:k=>`background:${lockHex(k.color)}`
  }
};

const elementOf=card=>card&&card.element&&ELEMENTS[card.element]||null;
function isLocked(card){const d=elementOf(card);return !!(d&&d.locked(card));}
/* Mặt thẻ: mystery khóa = "?"; ice/lock = icon thật + lớp phủ sprite (băng / xích + ổ khóa). */
function cardFaceHtml(card){
  const d=elementOf(card),locked=!!(d&&d.locked(card)),f=d&&d.face&&d.face(card,locked);
  if(f)return f;
  return `<span class="ic">${iconHtml(card.icon,card.art)}</span>${locked&&d.overlay?`<span class="g-ov g-${d.id}">${d.overlay(card)}</span>`:''}`;
}
function elementBadgeHtml(card){const d=elementOf(card);if(!d)return'';
  return `<i class="elb el-${d.id}"${d.badgeStyle?` style="${d.badgeStyle(card)}"`:''}>${d.badgeText?d.badgeText(card):d.badge}</i>`;}
function cardOut(k){const o={topic:k.topic,icon:k.icon};const key=String(k.icon||'').startsWith('img:')?String(k.icon).slice(4):'';const art=k.art||(key&&typeof ART_MANIFEST!=='undefined'&&ART_MANIFEST[key]);if(art)o.art=art;const d=elementOf(k);
  if(d){o.element=k.element;if(d.param)o[d.param.key]=k[d.param.key]!==undefined?k[d.param.key]:d.param.def;}return o;}   // dùng khi xuất JSON
function cardIn(x){const o={topic:String(x.topic),icon:String(x.icon)};if(x.art)o.art=String(x.art);
  let id=x.element,params=x;
  // Nhận luôn format gimmick của tool phân tích: g:{type:'ice'|'lock'|'question', n/color}.
  if(!id&&x.g&&x.g.type){id=x.g.type==='question'?'mystery':x.g.type;params=x.g;}
  const d=id&&ELEMENTS[id];
  if(d){o.element=id;if(d.param){const p=d.param,v=params[p.key]!==undefined?+params[p.key]:params.n!==undefined?+params.n:p.def;o[p.key]=p.colors?lockIdx(v):clamp(v|0,p.min,p.max);}}
  return o;} // dùng khi nhập JSON
function setElement(k,id,param){
  delete k.element;delete k.count;delete k.color;
  const d=ELEMENTS[id];if(!d)return;k.element=id;if(d.param)k[d.param.key]=param!==undefined?param:d.param.def;
}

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
function brushParam(){const d=ELEMENTS[brush.element];if(!d||!d.param)return undefined;
  const v=brush[d.param.key];return v!==undefined?v:d.param.def;}
function renderElementPicker(){
  const box=$('#elemRow');if(!box)return;box.innerHTML='';
  const mk=(id,label,title)=>{const b=el('button','sm'+((brush.element||'')===id?' on':''),label);b.title=title||'';
    b.onclick=()=>{brush.element=id||'';renderPalette();};box.append(b);};
  mk('','Thẻ thường','Đặt thẻ bình thường');
  Object.values(ELEMENTS).forEach(d=>mk(d.id,`${d.badge} ${d.name}`,d.desc));
  const d=ELEMENTS[brush.element];
  if(d&&d.param){
    const p=d.param,w=el('span','row elparam',p.label+': ');
    if(p.colors){
      LOCK_COLORS.forEach((c,i)=>{const b=el('button','sm swatch'+(brushParam()===i?' on':''),'');b.style.background=c[1];b.title=c[0];
        b.onclick=()=>{brush.color=i;renderPalette();};w.append(b);});
    }else{
      const inp=el('input');inp.type='number';inp.min=p.min;inp.max=p.max;inp.value=brushParam();inp.style.width='52px';
      inp.oninput=()=>{brush[p.key]=clamp(+inp.value||p.def,p.min,p.max);$('#brushPrev').innerHTML=iconHtml(brush.icon)+' '+d.badge+brush[p.key];};w.append(inp);
    }
    box.append(w);
  }
  const m=el('button','sm'+(tool==='mark'?' on':''),'🏷 Gắn/gỡ lên thẻ có sẵn');
  m.title='Click vào thẻ đã đặt để gắn element đang chọn (hoặc gỡ nếu đã có y hệt)';
  m.onclick=()=>{tool=tool==='mark'?'brush':'mark';renderPalette();};box.append(m);
}
