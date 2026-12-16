/* ================= constants ================= */
const COLS=5, VIS=4, TOPIC_ROWS=3, TCOL=2, MAX_ACTIVE=3;
// Cột chủ đề (TCOL) KHÔNG chứa thẻ icon nào (cả thẻ úp lẫn thẻ ngửa) -> 0 hàng thẻ.
const visOf=c=>c===TCOL?0:VIS;      // số hàng thẻ nhìn thấy của mỗi cột
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
