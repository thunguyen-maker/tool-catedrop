/* ================= settings & topics ================= */
function renderSettings(){const L=cur();$('#fName').value=L.name;$('#fMoves').value=L.moves;$('#fSlots').value=L.waitSlots;$('#fHidden').value=L.hiddenRows;const fa=$('#fAds');if(fa)fa.value=L.adSlots;}
function bindSettings(){
  $('#fName').oninput=e=>{cur().name=e.target.value;markDirty();save();renderLevels();renderJSON();};
  $('#fMoves').oninput=e=>{cur().moves=Math.max(1,+e.target.value||1);markDirty();save();renderJSON();renderSolve();renderStats();};
  $('#fSlots').onchange=e=>{cur().waitSlots=clamp(+e.target.value||3,1,5);renderSettings();changed();};
  const fa=$('#fAds');if(fa)fa.onchange=e=>{cur().adSlots=clamp(+e.target.value||0,0,3);renderSettings();changed();};
  $('#btnFullSlots').onclick=()=>{const L=cur();L.waitSlots=5;L.adSlots=0;renderSettings();changed();toast('Đã đặt Full slot: 5 ô chờ');};
  $('#fHidden').onchange=e=>{const L=cur();const min=Math.max(0,...L.cols.map((col,c)=>col.length-visOf(c)));
    L.hiddenRows=clamp(+e.target.value||0,min,80);if(+e.target.value<min)toast(`Có cột đang có ${min} thẻ úp, không thể giảm thấp hơn`);renderSettings();changed();};
}
