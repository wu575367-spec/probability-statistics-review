(function () {
  const STORE_COMPLETE = "psg-completed-chapters";
  const STORE_PLAN = "psg-plan-tasks";

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function showToast(text) {
    let el = document.getElementById("psg-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "psg-toast";
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;left:50%;bottom:88px;transform:translateX(-50%);background:#173b55;color:#fff;padding:10px 18px;border-radius:99px;font-size:14px;z-index:300;box-shadow:0 8px 24px rgba(0,0,0,.2);transition:opacity .25s;max-width:88vw;text-align:center;";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = "1";
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.opacity = "0"; }, 2200);
  }

  function renderMath() {
    if (typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false,
        strict: "ignore",
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"]
      });
    } catch (e) {
      console.warn("Math render error", e);
    }
  }

  function setupQuizzes() {
    document.querySelectorAll("[data-quiz]").forEach((quiz) => {
      const answer = (quiz.dataset.answer || "").toUpperCase();
      const buttons = Array.from(quiz.querySelectorAll(".quiz-options button"));
      const feedback = quiz.querySelector(".quiz-feedback");
      buttons.forEach((btn) => {
        btn.type = "button";
        btn.addEventListener("click", () => {
          if (quiz.dataset.answered === "1") return;
          quiz.dataset.answered = "1";
          const picked = (btn.dataset.choice || "").toUpperCase();
          const ok = picked === answer;
          buttons.forEach((b) => {
            b.disabled = true;
            if ((b.dataset.choice || "").toUpperCase() === answer) b.classList.add("correct");
          });
          if (!ok) btn.classList.add("incorrect");
          if (feedback) {
            feedback.hidden = false;
            feedback.classList.toggle("bad", !ok);
            feedback.innerHTML = "<strong>" + (ok ? "答对了。" : "这题选错了，正确答案是 " + answer + "。") + "</strong> " + feedback.innerHTML;
            feedback.setAttribute("aria-live", "polite");
          }
        });
      });
    });
  }

  function setupCompletion() {
    const completed = new Set(readStore(STORE_COMPLETE, []).map(String));
    function syncCards() {
      document.querySelectorAll("[data-card-chapter]").forEach((card) => {
        const id = String(card.dataset.cardChapter);
        const done = completed.has(id);
        card.classList.toggle("is-done", done);
        const badge = card.querySelector(".cc-done");
        if (badge) badge.hidden = !done;
      });
    }
    function syncButtons() {
      document.querySelectorAll("[data-complete-chapter]").forEach((btn) => {
        const id = String(btn.dataset.completeChapter);
        const done = completed.has(id);
        btn.textContent = done ? "✓ 本章已学完（点击取消）" : "标记本章已学完";
        btn.setAttribute("aria-pressed", done ? "true" : "false");
        const hint = btn.parentElement && btn.parentElement.querySelector(".finish-hint");
        if (hint) {
          hint.textContent = done ? "已记录：复习进度会保存在这台设备上。" : "学完一遍后再点，进度只保存在当前浏览器。";
          hint.classList.toggle("done", done);
        }
      });
      syncCards();
    }
    document.addEventListener("click", (e) => {
      const btn = e.target.closest && e.target.closest("[data-complete-chapter]");
      if (!btn) return;
      const id = String(btn.dataset.completeChapter);
      if (completed.has(id)) completed.delete(id); else completed.add(id);
      writeStore(STORE_COMPLETE, Array.from(completed));
      syncButtons();
      showToast(completed.has(id) ? "已标记本章学完" : "已取消本章完成标记");
    });
    syncButtons();
  }

  function setupPlan() {
    const boxes = Array.from(document.querySelectorAll("[data-plan-task]"));
    if (!boxes.length) return;
    const saved = new Set(readStore(STORE_PLAN, []));
    boxes.forEach((box) => { box.checked = saved.has(box.dataset.planTask); });
    const fill = document.querySelector("[data-plan-fill]");
    const percent = document.querySelector("[data-plan-percent]");
    const count = document.querySelector("[data-plan-count]");
    function sync() {
      const checked = boxes.filter((b) => b.checked);
      const pct = Math.round((checked.length / boxes.length) * 100);
      if (fill) fill.style.width = pct + "%";
      if (percent) percent.textContent = pct + "%";
      if (count) count.textContent = checked.length + " / " + boxes.length + " 项";
    }
    boxes.forEach((box) => {
      box.addEventListener("change", () => {
        const done = new Set(boxes.filter((b) => b.checked).map((b) => b.dataset.planTask));
        writeStore(STORE_PLAN, Array.from(done));
        sync();
        showToast(box.checked ? "任务已勾选" : "已取消勾选");
      });
    });
    const reset = document.querySelector("[data-plan-reset]");
    if (reset) {
      reset.addEventListener("click", () => {
        if (!confirm("确定清空全部计划勾选吗？")) return;
        boxes.forEach((b) => { b.checked = false; });
        writeStore(STORE_PLAN, []);
        sync();
      });
    }
    sync();
  }

  function setupSearch(inputId, itemSelector, statusId, emptyId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const items = Array.from(document.querySelectorAll(itemSelector));
    const status = statusId ? document.getElementById(statusId) : null;
    const empty = emptyId ? document.getElementById(emptyId) : null;
    const groupSelector = inputId === "formula-search" ? ".formula-chapter" : null;
    function run() {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      items.forEach((item) => {
        const hay = ((item.dataset.search || "") + " " + (item.textContent || "")).toLowerCase();
        const hit = !q || hay.includes(q);
        item.hidden = !hit;
        if (hit) shown++;
      });
      if (groupSelector) {
        document.querySelectorAll(groupSelector).forEach((group) => {
          group.hidden = !group.querySelector(".formula-item:not([hidden])");
        });
      }
      if (status) status.textContent = q ? "匹配到 " + shown + " 条" : "共 " + items.length + " 条";
      if (empty) empty.hidden = shown > 0 || !q;
    }
    input.addEventListener("input", run);
    const clear = input.closest(".search-box") && input.closest(".search-box").querySelector("[data-search-clear]");
    if (clear) clear.addEventListener("click", () => { input.value = ""; run(); input.focus(); });
    run();
  }

  function setupFormulaMask() {
    const btn = document.querySelector("[data-mask-formulas]");
    if (!btn) return;
    const items = Array.from(document.querySelectorAll(".formula-item"));
    btn.addEventListener("click", () => {
      const masked = document.body.classList.toggle("mask-formulas");
      btn.setAttribute("aria-pressed", masked ? "true" : "false");
      btn.textContent = masked ? "显示全部公式" : "遮住公式，默写自测";
      if (!masked) items.forEach((it) => it.classList.remove("revealed"));
      else showToast("已遮住公式：点任意一条可单独揭晓");
    });
    items.forEach((item) => {
      item.addEventListener("click", () => {
        if (document.body.classList.contains("mask-formulas")) item.classList.toggle("revealed");
      });
      item.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && document.body.classList.contains("mask-formulas")) {
          e.preventDefault();
          item.classList.toggle("revealed");
        }
      });
    });
  }

  function setupReadingProgress() {
    const bar = document.querySelector(".reading-progress span");
    if (!bar) return;
    function update() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = pct.toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function init() {
    renderMath();
    setupQuizzes();
    setupCompletion();
    setupPlan();
    setupSearch("formula-search", ".formula-item", "formula-status", "formula-empty");
    setupSearch("glossary-search", ".term-card", "glossary-status", "glossary-empty");
    setupFormulaMask();
    setupReadingProgress();
    // 让计划区里的链接优先跳转，不误触任务复选框
    document.querySelectorAll(".plan-task a").forEach((a) => {
      a.addEventListener("click", (e) => e.stopPropagation());
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();