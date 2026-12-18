/* ================= topics panel ================= */
function renderTopics(){
  const L=cur(),box=$('#topicsBox');box.innerHTML='';
  L.topics.forEach((t,i)=>{
    const row=el('div','trow'+(i<MAX_ACTIVE?' act':''));
    row.append(el('span','badge',i<MAX_ACTIVE?`#${i+1} · hiện từ đầu`:`#${i+1} · hàng chờ`));
    const dot=el('span','dotc');dot.style.background=catColor(t.id);
    const sel=document.createElement('select');
    if(!catalogLib(t.id)){const c=catById(t.id);sel.add(new Option(c?c.name:t.name,t.id));}
    store.lib.filter(c=>c.custom&&c.id!==t.id).forEach(c=>{const o=new Option(c.name+' (tự tạo)',c.id);o.disabled=L.topics.some((x,k)=>k!==i&&x.id===c.id);sel.add(o);});
    CATALOG.forEach(c=>{const id='c'+c[0],o=new Option(c[1],id);o.disabled=L.topics.some((x,k)=>k!==i&&x.id===id);sel.add(o);});
    sel.value=t.id;
    sel.onchange=()=>{const old=catById(t.id),nw=catalogLib(sel.value)||catById(sel.value);if(old&&t.name===old.name)t.name=nw.name;t.id=sel.value;changed();renderTopics();};
    const rq=el('input');rq.type='number';rq.min=1;rq.value=t.required;rq.title='Số thẻ yêu cầu';
    rq.oninput=()=>{t.required=Math.max(1,+rq.value||1);changed();};
    const ops=el('span','row');
    const b=(txt,fn,dis)=>{const x=el('button','sm',txt);x.disabled=!!dis;x.onclick=fn;return x;};
    ops.append(b('↑',()=>{[L.topics[i-1],L.topics[i]]=[L.topics[i],L.topics[i-1]];changed();renderTopics();},i===0),
               b('↓',()=>{[L.topics[i+1],L.topics[i]]=[L.topics[i],L.topics[i+1]];changed();renderTopics();},i===L.topics.length-1),
               b('✕',()=>{L.topics.splice(i,1);changed();renderTopics();}));
    const nm=el('input');nm.value=t.name;nm.title='Tên hiển thị';nm.style.gridColumn='2/4';nm.oninput=()=>{t.name=nm.value;changed();};
    row.append(dot,sel,rq,ops);
    // dòng tên + nút
    // Chìa (Key): hoàn thành chủ đề này -> mở mọi ổ khóa cùng màu
    const ks=document.createElement('select');ks.title='Chìa khóa: hoàn thành chủ đề này sẽ mở mọi ổ khóa cùng màu';ks.className='keysel';
    ks.add(new Option('🔑 —',''));LOCK_COLORS.forEach((c,k)=>ks.add(new Option('🔑 '+c[0],k)));
    ks.value=hasKey(t)?String(lockIdx(t.key)):'';const paintKs=()=>{ks.style.borderColor=hasKey(t)?lockHex(t.key):'';ks.style.borderWidth=hasKey(t)?'2px':'';};paintKs();
    ks.onchange=()=>{if(ks.value==='')delete t.key;else t.key=+ks.value;paintKs();changed();};
    const r2=el('div');r2.style.cssText='grid-column:1/-1;display:flex;gap:6px';nm.style.flex='1';r2.append(nm,ks,ops);
    row.innerHTML='';row.append(el('span','badge',i<MAX_ACTIVE?`#${i+1} · hiện từ đầu`:`#${i+1} · hàng chờ`),dot,sel,rq,r2);
    box.append(row);
  });
  $('#addTopic').onclick=()=>{const b=catById(brush.topic),free=b&&!L.topics.some(t=>t.id===b.id)?b:(()=>{const c=CATALOG.find(c=>!L.topics.some(t=>t.id==='c'+c[0]));return c&&catalogLib('c'+c[0]);})();if(!free)return;
    L.topics.push({id:free.id,name:free.name,required:4});changed();renderTopics();};
}
