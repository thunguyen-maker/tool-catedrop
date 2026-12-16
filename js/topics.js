/* ================= topics panel ================= */
function renderTopics(){
  const L=cur(),box=$('#topicsBox');box.innerHTML='';
  L.topics.forEach((t,i)=>{
    const row=el('div','trow'+(i<MAX_ACTIVE?' act':''));
    row.append(el('span','badge',i<MAX_ACTIVE?`#${i+1} · hiện từ đầu`:`#${i+1} · hàng chờ`));
    const dot=el('span','dotc');dot.style.background=catColor(t.id);
    const sel=document.createElement('select');
    store.lib.forEach(cat=>{const o=new Option(cat.name,cat.id);o.disabled=L.topics.some((x,k)=>k!==i&&x.id===cat.id);sel.add(o);});
    sel.value=t.id;
    sel.onchange=()=>{const old=catById(t.id),nw=catById(sel.value);if(old&&t.name===old.name)t.name=nw.name;t.id=sel.value;changed();renderTopics();};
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
    const r2=el('div');r2.style.cssText='grid-column:1/-1;display:flex;gap:6px';nm.style.flex='1';r2.append(nm,ops);
    row.innerHTML='';row.append(el('span','badge',i<MAX_ACTIVE?`#${i+1} · hiện từ đầu`:`#${i+1} · hàng chờ`),dot,sel,rq,r2);
    box.append(row);
  });
  $('#addTopic').onclick=()=>{const free=store.lib.find(c=>!L.topics.some(t=>t.id===c.id));if(!free)return toast('Hết chủ đề trong thư viện – hãy tạo thêm');
    L.topics.push({id:free.id,name:free.name,required:4});changed();renderTopics();};
}
