/* ================= nhập thẳng level gốc của Catedrop (level_XXXX.json) =================
 * Nhận object có board_top_down / reserve_columns, trả về level theo định dạng của tool (xem tools/convert_catedrop.js).
 *  - cột giữa: 3 collector = chủ đề đang hiện; reserve_columns[2] = chủ đề xếp hàng chờ; collector need=0 bị bỏ.
 *  - reserve_columns[c] = thẻ úp (trên->dưới) nằm phía trên các thẻ trên bàn.
 *  - card -> icon "img:<category>/<variant>"; flag=1 -> thẻ bí ẩn "?". */
const isCatedrop=o=>!!(o&&typeof o==='object'&&Array.isArray(o.board_top_down));
function catedropToLevel(j){
  const col=[];(j.board_top_down||[]).forEach(r=>{const x=r[TCOL];if(x&&x.type==='collector')col.push(x);});
  ((j.reserve_columns||[])[TCOL]||[]).forEach(x=>{if(x&&x.type==='collector')col.push(x);});
  // Đếm card theo category trước. Một số level gốc có collector need=0
  // nhưng vẫn chứa card của category đó (ví dụ Vegetable ở level 1). Nếu
  // bỏ collector này, các card trở thành card mồ côi và level vẫn được chơi.
  const cardCounts=new Map(),cardNames=new Map();
  for(let c=0;c<COLS;c++)if(c!==TCOL){
    const raw=[...((j.reserve_columns||[])[c]||[]),...(j.board_top_down||[]).map(r=>r[c])];
    raw.forEach(x=>{if(x&&x.type==='card'){cardCounts.set(+x.category,(cardCounts.get(+x.category)||0)+1);if(!cardNames.has(+x.category))cardNames.set(+x.category,x.name);}});
  }
  // collector flag=4 (GimmickType.Key) -> chủ đề mang chìa, extra = màu
  const seenTopics=new Set();
  const topics=col.map(c=>{
    const id='c'+c.category,n=cardCounts.get(+c.category)||0;
    if(!n&&!c.need)return null;
    const t={id,name:c.name,required:Math.max(1,+c.need||n)};
    if(c.art)t.art=c.art;if(+c.flag===4)t.key=lockIdx(+c.extra||0);
    seenTopics.add(+c.category);return t;
  }).filter(Boolean);
  // Nếu dữ liệu thiếu hẳn collector nhưng có card, vẫn tạo topic để không
  // biến card thành card không thể xếp được.
  cardCounts.forEach((n,category)=>{if(!seenTopics.has(category))topics.push({id:'c'+category,name:cardNames.get(category)||('Category '+category),required:n});});
  const columns=[];let total=0;
  for(let c=0;c<COLS;c++){
    // Dữ liệu gốc lưu reserve theo hướng trên -> dưới. Trong game, thẻ
    // gần board (đáy stack) rơi ra trước, nên đảo reserve trước khi nối
    // với board; engine refill cũng lấy reserve[0] làm thẻ kế tiếp.
    const reserveTopDown=c===TCOL?[]:[...((j.reserve_columns||[])[c]||[])].reverse();
    const cards=c===TCOL?[]:[...reserveTopDown,...(j.board_top_down||[]).map(r=>r[c])]
      .filter(x=>x&&x.type==='card').map(x=>{const o={topic:'c'+x.category,icon:`img:${x.category}/${x.variant}`};if(x.art)o.art=x.art;const f=+x.flag;
        // flag = GimmickType: 1 Question · 2 Ice (extra = số đếm) · 3 Lock (extra = màu)
        if(f===1)o.element='mystery';else if(f===2)setElement(o,'ice',clamp(+x.extra||3,1,30));else if(f===3)setElement(o,'lock',lockIdx(+x.extra||0));return o;});
    total+=cards.length;columns.push({column:c,faceDown:Math.max(0,cards.length-VIS),cards});
  }
  return{level:j.order||j.stage_id,name:'Catedrop '+(j.order||j.stage_id||''),moves:(+j.move_count>0?+j.move_count:Math.max(30,total*2)),waitSlots:3,adSlots:2,
    meta:{content_id:j.content_id,star_count:j.star_count,move_warn_count:j.move_warn_count,tutorial_id:j.tutorial_id,clear_coin_count:j.clear_coin_count,is_repeat:j.is_repeat},
    layout:{hiddenRows:Math.max(0,...columns.map(c=>c.faceDown))},topics,columns};
}

/* ---- danh mục chủ đề Catedrop (js/catalog.js) ---- */
const CAT_BY_ID=new Map((typeof CATALOG!=='undefined'?CATALOG:[]).map(c=>[c[0],c]));
/* id dạng 'c1009' -> chủ đề trong thư viện (tự tạo, ẩn khỏi danh sách chip) với đủ ảnh của nhóm đó. Không phải nhóm Catedrop -> null. */
function catalogLib(id){
  if(!/^c-?\d+$/.test(String(id)))return null;
  const c=CAT_BY_ID.get(+String(id).slice(1));if(!c)return null;
  let cat=catById(id);if(!cat){cat={id,name:c[1],color:randColor(),icons:[],hidden:true};store.lib.push(cat);}
  c[2].forEach(v=>{const ic='img:'+c[0]+'/'+v;if(!cat.icons.includes(ic))cat.icons.push(ic);});
  return cat;
}

/* ================= LƯU / XUẤT level theo ĐÚNG định dạng gốc Catedrop (như Levels/level_0021.json, level_0052.json) =================
 * Nhận level dạng tool (kết quả exportLevel) -> object gốc: board_top_down (4 hàng x 5 cột), reserve_columns, summary...
 * Cột giữa: 3 collector (hàng 0-2) + 1 ô "lock" (hàng 3); chủ đề thứ 4+ nằm trong reserve_columns[2]. reserve_columns[c] lưu trên -> dưới. */
function levelToCatedrop(o,n,meta){
  meta=meta||{};
  const T=o.topics,tById=new Map(T.map(t=>[t.id,t])),rows=VIS,catOf=id=>{const m=/^c(-?\d+)$/.exec(String(id));return m?+m[1]:0;};
  const variantOf=k=>{const m=/^img:(-?\d+)\/(\d+)$/.exec(k.icon||'');if(m)return +m[2];const a=/_(\d+)\.png$/.exec(k.art||'');return a?+a[1]:0;};
  const artDir=new Map();o.columns.forEach(c=>c.cards.forEach(k=>{if(k.art&&!artDir.has(k.topic))artDir.set(k.topic,k.art.replace(/_\d+\.png$/,''));}));
  const cardObj=(id,k)=>{const t=tById.get(k.topic)||{name:k.topic};let flag=0,extra=0;
    if(k.element==='mystery')flag=1;else if(k.element==='ice'){flag=2;extra=+k.count||3;}else if(k.element==='lock'){flag=3;extra=+k.color||0;}
    const x={id,type:'card',category:catOf(k.topic),name:t.name,variant:variantOf(k),flag,extra};if(k.art)x.art=k.art;return x;};
  const collObj=(id,t)=>{const key=t.key!==undefined&&t.key!==null&&t.key!=='';
    const x={id,type:'collector',category:catOf(t.id),name:t.name,need:t.required,flag:key?4:0,extra:key?(+t.key||0):0};
    const a=t.art||(artDir.has(t.id)?artDir.get(t.id)+'_00.png':null);if(a)x.art=a;return x;};
  const maxRes=Math.max(0,...o.columns.map(c=>Math.max(0,c.cards.length-rows))),step=Math.max(29,maxRes+1);
  const board=Array.from({length:rows},()=>Array(COLS).fill(null)),reserve=Array.from({length:COLS},()=>[]);
  for(let c=0;c<COLS;c++){
    const base=1+step*c;
    if(c===TCOL){for(let r=0;r<TOPIC_ROWS;r++)if(T[r])board[r][c]=collObj(4*(c+1)-r,T[r]);
      board[rows-1][c]={id:4*(c+1)-(rows-1),type:'lock',flag:0,extra:0};
      T.slice(TOPIC_ROWS).forEach((t,i)=>reserve[c].push(collObj(base+i,t)));continue;}
    const cards=(o.columns[c]||{cards:[]}).cards,hid=Math.max(0,cards.length-rows),vis=cards.slice(hid),top=rows-vis.length;
    vis.forEach((k,i)=>{const r=top+i;board[r][c]=cardObj(4*(c+1)-r,k);});
    cards.slice(0,hid).reverse().forEach((k,i)=>reserve[c].push(cardObj(base+i,k)));
  }
  const all=[...board.flat(),...reserve.flat()].filter(x=>x&&x.type==='card'),cats=new Set(all.map(x=>x.category));T.forEach(t=>cats.add(catOf(t.id)));
  const cnt={};all.forEach(x=>{cnt[x.category]=(cnt[x.category]||0)+1;});
  return{order:n,stage_id:n,content_id:meta.content_id!=null?meta.content_id:347000+n,cols:COLS,rows,move_count:o.moves,
    star_count:meta.star_count!=null?meta.star_count:7,move_warn_count:meta.move_warn_count!=null?meta.move_warn_count:10,tutorial_id:meta.tutorial_id!=null?meta.tutorial_id:0,
    clear_coin_count:meta.clear_coin_count!=null?meta.clear_coin_count:20,is_repeat:meta.is_repeat!=null?meta.is_repeat:0,
    board_top_down:board,reserve_columns:reserve,
    summary:{board_cards:board.flat().filter(x=>x&&x.type==='card').length,reserve_cards:reserve.flat().length,
      collectors:[2,1,0].filter(r=>board[r][TCOL]).map(r=>({category:board[r][TCOL].category,name:board[r][TCOL].name,need:board[r][TCOL].need})),
      distinct_categories:cats.size,collector_balanced:T.every(t=>cnt[catOf(t.id)]===t.required)}};
}
/* Chuỗi JSON ghi ra file: thụt 1 khoảng trắng như file gốc */
function catedropText(L,i){return JSON.stringify(levelToCatedrop(exportLevel(L,i),i+1,L.meta),null,1)+'\n';}
