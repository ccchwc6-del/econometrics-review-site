/* 考点速览卡 · 两科共用（v1.25 起为底部抽屉：背景变暗、题目不动，下滑/点背景/Esc 关闭）
 * 用法：页面里任何 <div class="qb-kp" data-kp="2.5.3"> 都会被就地增强成「点开看考点」。
 * 数据：同目录下的 kp-notes.js（window.__KP_NOTES），首次交互/空闲时懒加载。
 */
(function () {
  "use strict";

  var OPEN = null;           // 当前展开的 card 节点
  var OPEN_PANEL = null;     // 当前抽屉面板（打开时挂到 body，关闭后挂回 card）
  var BACKDROP = null;       // 变暗背景（单例）
  var closeTimer = null, closingPanel = null, closingHost = null;
  var savedOverflow = "", savedPadRight = "";
  var NOTES = null;          // window.__KP_NOTES
  var notesLoading = false;
  var notesWaiters = [];

  function srcDir() {
    var s = document.currentScript;
    if (!s) {
      var all = document.getElementsByTagName("script");
      for (var i = all.length - 1; i >= 0; i--) {
        if (/(^|\/)kp-card\.js(\?|$)/.test(all[i].src)) { s = all[i]; break; }
      }
    }
    if (!s || !s.src) return "./";
    return s.src.replace(/kp-card\.js(\?.*)?$/, "");
  }

  var BASE = srcDir();
  // 把自身 src 上的 ?v= 透传给 kp-notes.js，避免缓存优先的 Service Worker 拿到旧数据
  var QS = (function () {
    var s = document.currentScript;
    if (!s || !s.src) return "";
    var m = /kp-card\.js(\?[^#]*)$/.exec(s.src);
    return m ? m[1] : "";
  })();

  function loadNotes(cb) {
    if (NOTES) { cb(NOTES); return; }
    if (cb) notesWaiters.push(cb);
    if (notesLoading) return;
    notesLoading = true;
    var sc = document.createElement("script");
    sc.src = BASE + "kp-notes.js" + QS;
    sc.async = true;
    sc.onload = function () {
      NOTES = window.__KP_NOTES || null;
      notesLoading = false;
      notesWaiters.splice(0).forEach(function (fn) { try { fn(NOTES); } catch (e) {} });
    };
    sc.onerror = function () {
      notesLoading = false;
      notesWaiters.splice(0).forEach(function (fn) { try { fn(null); } catch (e) {} });
    };
    document.head.appendChild(sc);
  }

  function idlePrefetch() {
    var run = function () { loadNotes(null); };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 1500);
  }

  function kpOf(code) {
    if (!NOTES || !NOTES.kps) return null;
    return NOTES.kps[code] || null;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  var UID = 0;

  function buildPanel(code) {
    var kp = kpOf(code);
    var box = document.createElement("div");
    box.className = "kpc-panel kpc-sheet";
    box.id = "kpc-" + (++UID);
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "考点 " + code);
    box.tabIndex = -1;
    var grab = '<div class="kpc-grab" aria-hidden="true"></div>';
    if (!kp) {
      box.innerHTML = grab + '<div class="kpc-empty">考点资料没加载出来，刷新一次页面再试。</div>';
      attachSwipe(box);
      return box;
    }
    var html = grab + '<div class="kpc-head"><span class="kpc-name">' + esc(kp.t || "") + '</span>' +
      '<span class="kpc-meta">考点 ' + esc(code) + (kp.n ? ' · ' + kp.n + ' 题' : "") + '</span></div>';
    // 口诀若与第一条要点重复（源数据常见），就不再单列，避免同一句话出现两次
    var norm = function (s) {
      return String(s || "").replace(/[\s，。、；：,.;:…—\-（）()「」“”"']/g, "");
    };
    var mnemDupe = kp.m && kp.b && kp.b.length &&
      (norm(kp.m).slice(0, 16) === norm(kp.b[0]).slice(0, 16));
    if (kp.m && !mnemDupe) html += '<p class="kpc-mnem"><span class="kpc-tag">口诀</span>' + esc(kp.m) + '</p>';
    if (kp.b && kp.b.length) {
      html += '<ul class="kpc-bullets">';
      for (var i = 0; i < kp.b.length; i++) html += "<li>" + kp.b[i] + "</li>";
      html += "</ul>";
    }
    if (kp.w) html += '<div class="kpc-warn"><span class="kpc-tag">易错</span>' + esc(kp.w) + "</div>";
    var foot = "";
    if (kp.a && document.getElementById(kp.a)) {
      foot += '<a class="kpc-jump" href="#' + esc(kp.a) + '">去笔记看全文 ›</a>';
    }
    foot += '<span class="kpc-tip">下滑、点空白处或按 Esc 关闭</span>';
    html += '<div class="kpc-foot">' + foot + "</div>";
    box.innerHTML = html;
    attachSwipe(box);

    var jump = box.querySelector(".kpc-jump");
    if (jump) {
      jump.addEventListener("click", function (ev) {
        ev.preventDefault();
        if (!document.getElementById(kp.a)) return;
        close(); // 先关抽屉淡出（240ms），等它滑下再切视图，不瞬间跳
        setTimeout(function () {
          var noteTab = Array.prototype.slice.call(document.querySelectorAll(".qb-tab-btn"))
            .filter(function (b) { return /笔记/.test(b.textContent || ""); })[0];
          if (noteTab) noteTab.click();
          requestAnimationFrame(function () {
            var el = document.getElementById(kp.a);
            if (!el) return;
            el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" });
            el.classList.add("wf-flash-h");
            setTimeout(function () { el.classList.remove("wf-flash-h"); }, 1500);
          });
        }, reduced() ? 0 : 260);
      });
    }
    return box;
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function ensureBackdrop() {
    if (BACKDROP) return BACKDROP;
    BACKDROP = document.createElement("div");
    BACKDROP.className = "kpc-backdrop";
    BACKDROP.hidden = true;
    BACKDROP.addEventListener("click", function () { close(); });
    document.body.appendChild(BACKDROP);
    return BACKDROP;
  }

  function lockScroll(on) {
    if (on) {
      savedOverflow = document.body.style.overflow;
      savedPadRight = document.body.style.paddingRight;
      var sw = window.innerWidth - document.documentElement.clientWidth;
      if (sw > 0) document.body.style.paddingRight = sw + "px"; // 补滚动条宽度，题目不横移
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = savedOverflow;
      document.body.style.paddingRight = savedPadRight;
    }
  }

  // 把正在滑下的抽屉立刻收尾（快速重开/切换考点时用）
  function settleClose() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    if (closingPanel) {
      closingPanel.hidden = true;
      if (closingHost) closingHost.appendChild(closingPanel);
      closingPanel = null; closingHost = null;
    }
    if (BACKDROP && !OPEN) BACKDROP.hidden = true;
  }

  function close(instant) {
    if (!OPEN) return;
    var host = OPEN, panel = OPEN_PANEL;
    var btn = host.querySelector(".qb-kp-btn");
    OPEN = null; OPEN_PANEL = null;
    host.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (BACKDROP) { BACKDROP.classList.remove("is-in"); BACKDROP.style.opacity = ""; }
    lockScroll(false);
    if (panel) {
      panel.classList.remove("is-in", "is-drag");
      panel.style.transform = "";
      closingPanel = panel; closingHost = host;
      if (instant || reduced()) settleClose();
      else closeTimer = setTimeout(settleClose, 240);
      if (btn && document.activeElement === panel) {
        try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
      }
    } else if (BACKDROP) BACKDROP.hidden = true;
  }

  function open(host, btn, panel) {
    if (OPEN && OPEN !== host) close(true);
    settleClose();
    OPEN = host; OPEN_PANEL = panel;
    host.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-controls", panel.id);
    var bd = ensureBackdrop();
    document.body.appendChild(panel); // 挂到 body：fixed 抽屉不受题卡布局/变换影响，题目不动
    bd.hidden = false;
    panel.hidden = false;
    panel.style.transform = "";
    lockScroll(true);
    void panel.offsetHeight; // 先落位到 translateY(105%) 再加 is-in，才有滑上动画
    bd.classList.add("is-in");
    panel.classList.add("is-in");
    try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
  }

  // 下滑关闭：从把手/标题区拖，或内容已滚到顶时下拉；超过 80px 松手关闭，否则弹回
  function attachSwipe(panel) {
    var startY = 0, dy = 0, dragging = false, pid = null;
    panel.addEventListener("pointerdown", function (ev) {
      if (panel !== OPEN_PANEL || pid !== null) return;
      var inGrab = ev.target.closest && ev.target.closest(".kpc-grab,.kpc-head");
      if (!inGrab && panel.scrollTop > 0) return;
      startY = ev.clientY; dy = 0; dragging = false; pid = ev.pointerId;
    });
    panel.addEventListener("pointermove", function (ev) {
      if (pid === null || ev.pointerId !== pid) return;
      dy = ev.clientY - startY;
      if (!dragging) {
        if (dy < 8) return;
        dragging = true;
        panel.classList.add("is-drag");
        try { panel.setPointerCapture(pid); } catch (e) {}
      }
      panel.style.transform = "translateY(" + Math.max(0, dy) + "px)";
      if (BACKDROP) BACKDROP.style.opacity = String(Math.max(0, 1 - dy / 320));
      ev.preventDefault();
    });
    function end(ev) {
      if (pid === null || ev.pointerId !== pid) return;
      pid = null;
      if (!dragging) return;
      dragging = false;
      panel.classList.remove("is-drag");
      if (dy > 80) close();
      else {
        panel.style.transform = "";
        if (BACKDROP) BACKDROP.style.opacity = "";
      }
      dy = 0;
    }
    panel.addEventListener("pointerup", end);
    panel.addEventListener("pointercancel", end);
  }

  function enhance(el) {
    if (!el || el.getAttribute("data-kpc")) return;
    var code = el.getAttribute("data-kp");
    if (!code) return;
    el.setAttribute("data-kpc", "1");
    el.classList.add("qb-kp-live");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "qb-kp-btn";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "dialog");

    var codeEl = el.querySelector(".qb-kp-code");
    var titleEl = el.querySelector(".qb-kp-title");
    // 原有「看笔记」链接搬进卡片底部
    var oldLink = el.querySelector(".wf-note-link");
    if (oldLink) oldLink.parentNode.removeChild(oldLink);

    btn.appendChild(codeEl || (function () {
      var s = document.createElement("span");
      s.className = "qb-kp-code";
      s.textContent = "考点 " + code;
      return s;
    })());
    if (titleEl) btn.appendChild(titleEl);
    else {
      var t = document.createElement("span");
      t.className = "qb-kp-title";
      btn.appendChild(t);
    }
    var caret = document.createElement("span");
    caret.className = "qb-kp-caret";
    caret.setAttribute("aria-hidden", "true");
    caret.textContent = "⌄";
    btn.appendChild(caret);

    el.innerHTML = "";
    el.appendChild(btn);

    var panel = null;
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!panel) { panel = buildPanel(code); el.appendChild(panel); }
      if (el.classList.contains("is-open")) { close(); return; }
      open(el, btn, panel);
      if (!NOTES) {
        // 数据还没到：先显示占位，加载完重绘
        loadNotes(function () {
          if (!panel) return;
          var fresh = buildPanel(code);
          panel.parentNode.replaceChild(fresh, panel);
          panel = fresh;
          btn.setAttribute("aria-controls", panel.id);
          if (el.classList.contains("is-open")) {
            OPEN_PANEL = panel;
            panel.hidden = false;
            void panel.offsetHeight;
            panel.classList.add("is-in");
          }
        });
      }
    });

    var title = el.querySelector(".qb-kp-title");
    if (!title || !title.textContent.trim()) {
      loadNotes(function () {
        var kp = kpOf(code);
        var tEl = el.querySelector(".qb-kp-title");
        if (kp && tEl && !tEl.textContent.trim()) tEl.textContent = kp.t || "";
      });
    }
  }

  function scan(root) {
    var list = (root || document).querySelectorAll('.qb-kp[data-kp]:not([data-kpc])');
    for (var i = 0; i < list.length; i++) enhance(list[i]);
  }

  function boot() {
    scan(document);
    var mo = new MutationObserver(function (muts) {
      var need = false;
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { need = true; break; }
      }
      if (need) scan(document);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") close();
    });
    document.addEventListener("click", function (ev) {
      if (!OPEN) return;
      if (OPEN.contains(ev.target)) return;
      if (OPEN_PANEL && OPEN_PANEL.contains(ev.target)) return;
      close();
    });
    idlePrefetch();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.KPCard = {
    open: function (code) { loadNotes(null); },
    notes: function () { return NOTES; }
  };
})();