(function () {
  const delimiters = [
    { left: "$$", right: "$$", display: true },
    { left: "\\[", right: "\\]", display: true },
    { left: "\\(", right: "\\)", display: false }
  ];
  let scheduled = null;
  let observer = null;
  function katexFix(root) {
    if (!window.katex) return;
    root.querySelectorAll(".math-display, .math-inline").forEach((el) => {
      let txt = el.textContent || "";
      if (!/\\[a-zA-Z]+/.test(txt)) return;
      txt = txt.replace(/\\max(?=[A-Za-z])/g, "\\max_").replace(/\\min(?=[A-Za-z])/g, "\\min_").replace(/\\iint(?=[A-Za-z])/g, "\\iint_");
      if (el.querySelector(".katex")) return;
      try {
        const display = el.classList.contains("math-display");
        el.innerHTML = window.katex.renderToString(txt, {
          displayMode: display, throwOnError: true, strict: "ignore"
        });
      } catch (e) {}
    });
  }
  function autoRender(root) {
    if (typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(root, {
        delimiters, throwOnError: false, strict: "ignore",
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"]
      });
    } catch (e) {}
  }
  function repair() {
    if (observer) observer.disconnect();
    katexFix(document.body);
    autoRender(document.body);
    if (observer) observer.observe(document.body, { childList: true, subtree: true });
  }
  function schedule() {
    if (scheduled) clearTimeout(scheduled);
    scheduled = setTimeout(() => { scheduled = null; repair(); }, 120);
  }
  function start() {
    repair();
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length) { schedule(); break; }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.addEventListener("load", schedule);
})();