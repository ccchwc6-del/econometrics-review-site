/* 考点速览卡 · 两科共用
 * 用法：页面里任何 <div class="qb-kp" data-kp="2.5.3"> 都会被就地增强成「点开看考点」。
 * 数据：同目录下的 kp-notes.js（window.__KP_NOTES），首次交互/空闲时懒加载。
 */
(function () {
  "use strict";

  var OPEN = null;           // 当前展开的 card 节点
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
    box.className = "kpc-panel";
    box.id = "kpc-" + (++UID);
    box.hidden = true;
    if (!kp) {
      box.innerHTML = '<div class="kpc-empty">考点资料没加载出来，刷新一次页面再试。</div>';
      return box;
    }
    var html = '<div class="kpc-head"><span class="kpc-name">' + esc(kp.t || "") + '</span>' +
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
    foot += '<span class="kpc-tip">点方框外或按 Esc 关闭</span>';
    html += '<div class="kpc-foot">' + foot + "</div>";
    box.innerHTML = html;

    var jump = box.querySelector(".kpc-jump");
    if (jump) {
      jump.addEventListener("click", function (ev) {
        ev.preventDefault();
        var target = document.getElementById(kp.a);
        close();
        if (!target) return;
        // 章节页的笔记在「精讲笔记」浮层里，先切视图再定位
        {
          var noteTab = Array.prototype.slice.call(document.querySelectorAll(".qb-tab-btn"))
            .filter(function (b) { return /笔记/.test(b.textContent || ""); })[0];
          if (noteTab) noteTab.click();
        }
        setTimeout(function () {
          var el = document.getElementById(kp.a);
          if (!el) return;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("wf-flash-h");
          setTimeout(function () { el.classList.remove("wf-flash-h"); }, 1600);
        }, 120);
      });
    }
    return box;
  }

  function close() {
    if (!OPEN) return;
    OPEN.classList.remove("is-open");
    var btn = OPEN.querySelector(".qb-kp-btn");
    var panel = OPEN.querySelector(".kpc-panel");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (panel) panel.hidden = true;
    OPEN = null;
  }

  function open(host, btn, panel) {
    if (OPEN && OPEN !== host) close();
    OPEN = host;
    host.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    panel.hidden = false;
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
          if (el.classList.contains("is-open")) panel.hidden = false;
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