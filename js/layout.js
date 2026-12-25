/* Kéo giãn / thu gọn từng khung: kéo thanh dọc giữa các khung (danh sách level | bàn | bảng chỉnh sửa).
 * Nháy đúp vào thanh = thu gọn khung đó (nháy đúp lần nữa = mở lại). Kích thước được nhớ trong trình duyệt. */
(function(){
  const KEY='catedrop-layout-v1',main=document.querySelector('main'),left=$('#left'),right=$('#right');
  if(!main||!left||!right)return;
  const DEF={lw:230,rw:400},MAXW=700;
  let sz=Object.assign({},DEF,(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return {};}})());
  let lastOpen={lw:sz.lw>40?sz.lw:DEF.lw,rw:sz.rw>40?sz.rw:DEF.rw};
  const mk=(cls,title)=>{const d=document.createElement('div');d.className='splitter '+cls;d.title=title;main.append(d);return d;};
  const sl=mk('sp-left','Kéo để đổi độ rộng danh sách level · nháy đúp để thu gọn / mở'),sr=mk('sp-right','Kéo để đổi độ rộng bảng chỉnh sửa · nháy đúp để thu gọn / mở');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function place(){
    const m=main.getBoundingClientRect(),l=left.getBoundingClientRect(),r=right.getBoundingClientRect();
    sl.style.left=(l.right-m.left-4)+'px';sr.style.left=(r.left-m.left-4)+'px';
  }
  function apply(save=true){
    main.style.setProperty('--lw',sz.lw+'px');main.style.setProperty('--rw',sz.rw+'px');
    left.classList.toggle('collapsed',sz.lw<=0);right.classList.toggle('collapsed',sz.rw<=0);
    place();if(save)try{localStorage.setItem(KEY,JSON.stringify(sz));}catch(e){}
  }
  function drag(handle,which){
    handle.addEventListener('pointerdown',ev=>{
      ev.preventDefault();handle.setPointerCapture(ev.pointerId);document.body.classList.add('resizing');
      const mv=e=>{
        const m=main.getBoundingClientRect();
        let w=which==='lw'?e.clientX-m.left:m.right-e.clientX;
        w=clamp(w,0,MAXW);if(w<60)w=0;          // kéo sát mép = thu gọn hẳn
        sz[which]=Math.round(w);if(w>0)lastOpen[which]=sz[which];apply(false);
      };
      const up=()=>{handle.removeEventListener('pointermove',mv);handle.removeEventListener('pointerup',up);handle.removeEventListener('pointercancel',up);document.body.classList.remove('resizing');apply(true);};
      handle.addEventListener('pointermove',mv);handle.addEventListener('pointerup',up);handle.addEventListener('pointercancel',up);
    });
    handle.addEventListener('dblclick',()=>{sz[which]=sz[which]>0?0:(lastOpen[which]||DEF[which]);apply();});
  }
  drag(sl,'lw');drag(sr,'rw');
  addEventListener('resize',place);
  if(window.ResizeObserver){const ro=new ResizeObserver(place);ro.observe(left);ro.observe(right);ro.observe(main);}
  apply(false);
})();
