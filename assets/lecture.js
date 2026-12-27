(function () {
  const TOTAL = 99;
  const STORE_LAST = "psg-lecture-last-page";
  const img = document.getElementById("lecture-image");
  if (!img) return;
  const pageInput = document.getElementById("page-input");
  const jump = document.getElementById("chapter-jump");
  const caption = document.getElementById("page-caption");
  const zoomLabel = document.getElementById("zoom-label");
  const viewer = document.getElementById("lecture-viewer");
  const wrap = document.getElementById("page-wrap");
  const resumeBtn = document.getElementById("resume-read");
  let current = 1;
  let zoom = 1;
  let last = 1;
  try { last = Math.min(TOTAL, Math.max(1, Number(localStorage.getItem(STORE_LAST)) || 1)); } catch (e) {}
  const chapterNames = [
    [1, 3, "封面与使用说明"], [4, 17, "第 1 章 随机事件与概率"], [18, 29, "第 2 章 一维随机变量"],
    [30, 41, "第 3 章 多维随机变量"], [42, 50, "第 4 章 数字特征"], [51, 56, "第 5 章 极限定理"],
    [57, 64, "第 6 章 样本及抽样分布"], [65, 75, "第 7 章 参数估计"], [76, 85, "第 8 章 假设检验"],
    [86, 91, "第 9 章 方差分析与回归"], [92, 94, "附录 A 公式速查"], [95, 97, "附录 B 分位数表"], [98, 99, "附录 C 72 小时路线"]
  ];
  function chapterFor(n) { const c = chapterNames.find(([a,b]) => n >= a && n <= b); return c ? c[2] : ""; }
  function chapterStart(n) { const c = chapterNames.find(([a,b]) => n >= a && n <= b); return c ? c[0] : 1; }
  function clamp(n) { n = Math.round(Number(n)); return Number.isFinite(n) ? Math.min(TOTAL, Math.max(1, n)) : 1; }
  function parseHash() {
    const m = location.hash.match(/#p(?:age)?=(\d+)/i) || location.hash.match(/#(\d+)$/);
    return m ? clamp(m[1]) : null;
  }
  function show(n, push = true) {
    n = clamp(n);
    current = n;
    img.src = "assets/pages/page-" + String(n).padStart(3, "0") + ".webp";
    img.alt = "原讲义第 " + n + " 页，共 " + TOTAL + " 页";
    pageInput.value = String(n);
    caption.textContent = "第 " + n + " 页 · " + chapterFor(n);
    jump.value = String(chapterStart(n));
    try { localStorage.setItem(STORE_LAST, String(n)); } catch (e) {}
    if (push) history.replaceState(null, "", "#p=" + n);
    resumeBtn.hidden = !(last && last !== n);
    if (last && last !== n) resumeBtn.textContent = "回到上次阅读：第 " + last + " 页";
    document.title = "第 " + n + " 页 · 原讲义逐页阅读 · 概率论与数理统计";
    // preload neighbours
    [n - 1, n + 1].forEach((k) => { if (k >= 1 && k <= TOTAL) { const p = new Image(); p.src = "assets/pages/page-" + String(k).padStart(3, "0") + ".webp"; } });
    viewer.scrollTop = 0;
  }
  function setZoom(z) {
    zoom = Math.min(2.4, Math.max(1, z));
    wrap.style.width = (zoom * 100) + "%";
    wrap.style.maxWidth = zoom === 1 ? "900px" : "none";
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
  }
  document.getElementById("prev-page").addEventListener("click", () => show(current - 1));
  document.getElementById("next-page").addEventListener("click", () => show(current + 1));
  document.getElementById("prev-page-bottom").addEventListener("click", () => show(current - 1));
  document.getElementById("next-page-bottom").addEventListener("click", () => show(current + 1));
  pageInput.addEventListener("change", () => show(pageInput.value));
  pageInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); show(pageInput.value); pageInput.blur(); } });
  jump.addEventListener("change", () => show(jump.value));
  document.getElementById("zoom-in").addEventListener("click", () => setZoom(zoom + 0.25));
  document.getElementById("zoom-out").addEventListener("click", () => setZoom(zoom - 0.25));
  document.getElementById("zoom-fit").addEventListener("click", () => setZoom(1));
  resumeBtn.addEventListener("click", () => show(last));
  document.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); show(current - 1); }
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); show(current + 1); }
    if (e.key === "Home") { e.preventDefault(); show(1); }
    if (e.key === "End") { e.preventDefault(); show(TOTAL); }
  });
  window.addEventListener("hashchange", () => { const n = parseHash(); if (n && n !== current) show(n, false); });
  setZoom(1);
  show(parseHash() || last || 1);
})();