/* 全站搜索（考点 / 题目 / 笔记小节）— 纯静态，无依赖
   数据来自同目录 search-index.js（window.__SEARCH_INDEX）
   打开方式：右下角放大镜 / Ctrl(⌘)+K / 按 “/”
*/
(function () {
  "use strict";
  var IDX = window.__SEARCH_INDEX;
  if (!IDX) return;

  var ROOT = location.pathname.indexOf("/chapters/") !== -1 ? "../" : "./";
  var CH_NUM = { 1: "01", 2: "02", 3: "03", 4: "04", 5: "05", 6: "06", 7: "07", 8: "08" };

  // ---------- 预处理（小写化，供匹配） ----------
  var KPS = [], SECTIONS = [], QS = [];
  (IDX.kps || []).forEach(function (k) {
    KPS.push({ ch: k[0], code: k[1], title: k[2], q: k[3], hay: (k[1] + " " + k[2]).toLowerCase() });
  });
  (IDX.sections || []).forEach(function (s) {
    SECTIONS.push({ ch: s[0], anchor: s[1], title: s[2], hay: (s[2] + " " + s[1]).toLowerCase() });
  });
  (IDX.qs || []).forEach(function (q) {
    QS.push({ ch: q[0], id: q[1], type: q[2], kp: q[3], stem: q[4], opts: q[5] || "", hay: ("q" + q[1] + " " + q[4] + " " + (q[5] || "")).toLowerCase() });
  });
  var KP_TITLE = {};
  KPS.forEach(function (k) { KP_TITLE[k.code] = k.title; });

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function mark(text, tokens) {
    var out = esc(text);
    tokens.forEach(function (t) {
      if (!t) return;
      var re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      out = out.replace(re, "<mark>$1</mark>");
    });
    return out;
  }
  function snippet(text, tokens, width) {
    var low = text.toLowerCase(), at = -1;
    for (var i = 0; i < tokens.length; i++) {
      at = low.indexOf(tokens[i]);
      if (at >= 0) break;
    }
    if (at < 0) return mark(text.slice(0, width), tokens);
    var start = Math.max(0, at - Math.floor(width / 3));
    var cut = text.slice(start, start + width);
    return (start > 0 ? "…" : "") + mark(cut, tokens) + (start + width < text.length ? "…" : "");
  }

  // ---------- 搜索 ----------
  function search(qRaw) {
    var q = String(qRaw || "").trim().toLowerCase();
    if (!q) return [];
    var tokens = q.split(/\s+/).filter(Boolean);
    var out = [];
    var qid = /^q?(\d{1,3})$/.exec(q);
    var code = /^\d+(\.\d+){1,2}$/.test(q) ? q : null;

    KPS.forEach(function (k) {
      var ok = tokens.every(function (t) { return k.hay.indexOf(t) >= 0; });
      if (!ok) return;
      var score = code && k.code.indexOf(code) === 0 ? 100 : (k.title.toLowerCase().indexOf(q) === 0 ? 60 : 40);
      out.push({ kind: "kp", score: score, ch: k.ch, code: k.code, q: k.q, text: k.code + " " + k.title, title: k.title, tokens: tokens });
    });
    SECTIONS.forEach(function (s) {
      var ok = tokens.every(function (t) { return s.hay.indexOf(t) >= 0; });
      if (!ok) return;
      out.push({ kind: "sec", score: s.title.toLowerCase().indexOf(q) === 0 ? 55 : 35, ch: s.ch, anchor: s.anchor, text: s.title, title: s.title, tokens: tokens });
    });
    QS.forEach(function (x) {
      var ok = tokens.every(function (t) { return x.hay.indexOf(t) >= 0; });
      if (!ok) return;
      var score = 30;
      if (qid && String(x.id) === qid[1]) score = 120;
      else if (x.stem.toLowerCase().indexOf(q) === 0) score = 70;
      out.push({ kind: "q", score: score, ch: x.ch, id: x.id, type: x.type, kp: x.kp, text: x.stem, title: x.stem, tokens: tokens });
    });
    out.sort(function (a, b) { return b.score - a.score || a.ch - b.ch; });

    var caps = { kp: 6, sec: 6, q: 14 }, picked = [];
    var count = { kp: 0, sec: 0, q: 0 };
    out.forEach(function (r) {
      if (count[r.kind] >= caps[r.kind]) return;
      count[r.kind]++; picked.push(r);
    });
    return picked;
  }

  function hrefOf(r) {
    if (r.kind === "kp") return ROOT + "chapters/ch0" + r.ch + ".html" + (r.q ? "?q=" + r.q : "");
    if (r.kind === "sec") return ROOT + "chapters/ch0" + r.ch + ".html#" + r.anchor;
    return ROOT + "chapters/ch0" + r.ch + ".html?q=" + r.id;
  }

  // ---------- 样式 ----------
  var css = document.createElement("style");
  css.textContent = [
    ".ss-fab{position:fixed;right:18px;bottom:20px;z-index:940;width:46px;height:46px;border-radius:50%;border:none;",
    "background:#141413;color:#faf9f5;display:flex;align-items:center;justify-content:center;cursor:pointer;",
    "box-shadow:0 8px 22px rgba(20,20,19,.22);transition:transform .18s ease,background .18s ease,opacity .18s ease}",
    ".ss-fab:hover{transform:translateY(-2px);background:#a9583e}",
    ".ss-fab svg{width:20px;height:20px;display:block}",
    "body.ux-focus.mode-qb .ss-fab{bottom:96px}",
    "body.ux-focus .ss-fab{bottom:calc(96px + env(safe-area-inset-bottom,0px))}",
    /* 手指滚动时让位：半透明缩小，停手 0.5s 复原，避免压住正在点的行 */
    ".ss-fab.tucked{opacity:.28;transform:scale(.86)}",
    ".ss-fab.tucked:hover{opacity:.9;transform:scale(.92)}",
    "@media (max-width:560px){",
    ".ss-fab{width:42px;height:42px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px))}",
    ".ss-fab svg{width:18px;height:18px}",
    "}",
    "@media print{.ss-fab,.ss-ov{display:none!important}}",
    ".ss-ov{position:fixed;inset:0;z-index:1500;display:none;background:rgba(20,20,19,.38);",
    "-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);padding:10vh 16px 16px}",
    ".ss-ov.open{display:block}",
    ".ss-panel{max-width:660px;margin:0 auto;background:#faf9f5;border:1px solid #e6dfd8;border-radius:14px;",
    "box-shadow:0 24px 60px rgba(20,20,19,.28);overflow:hidden;display:flex;flex-direction:column;max-height:74vh}",
    ".ss-inbar{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #e6dfd8;background:#fff}",
    ".ss-inbar svg{width:17px;height:17px;color:#8e8b82;flex:0 0 auto}",
    ".ss-input{flex:1 1 auto;min-width:0;border:none;outline:none;background:transparent;font-size:15px;",
    "font-family:'Microsoft YaHei','PingFang SC',-apple-system,sans-serif;color:#141413}",
    ".ss-kbd{font:11px/1.6 'JetBrains Mono',Consolas,monospace;color:#8e8b82;border:1px solid #e6dfd8;",
    "border-radius:5px;padding:1px 6px;background:#faf9f5;flex:0 0 auto}",
    ".ss-res{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 0 10px}",
    ".ss-grp{font-size:11.5px;letter-spacing:.06em;color:#8e8b82;padding:10px 16px 4px;text-transform:uppercase}",
    ".ss-row{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:9px 16px;cursor:pointer}",
    ".ss-row:hover,.ss-row.act{background:rgba(204,120,92,.09)}",
    ".ss-tag{font:11px/1.5 'JetBrains Mono',Consolas,monospace;color:#a9583e;background:rgba(204,120,92,.12);",
    "border-radius:5px;padding:1px 6px;white-space:nowrap}",
    ".ss-main{font-size:13.5px;line-height:1.55;color:#3d3d3a;overflow:hidden;display:-webkit-box;",
    "-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    ".ss-main mark{background:rgba(204,120,92,.28);color:#141413;border-radius:3px;padding:0 1px}",
    ".ss-go{font-size:11.5px;color:#8e8b82;white-space:nowrap}",
    ".ss-empty{padding:26px 16px;text-align:center;color:#8e8b82;font-size:13px}",
    ".ss-foot{border-top:1px solid #e6dfd8;background:#fff;padding:7px 14px;font-size:11.5px;color:#8e8b82;",
    "display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between}",
    "@media (max-width:560px){.ss-ov{padding:6vh 10px 10px}.ss-panel{max-height:80vh}}"
  ].join("");
  document.head.appendChild(css);

  // ---------- DOM ----------
  var fab = document.createElement("button");
  fab.type = "button";
  fab.className = "ss-fab";
  fab.setAttribute("aria-label", "全站搜索（Ctrl+K）");
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4.2-4.2"></path></svg>';
  document.body.appendChild(fab);

  // 滚动时淡出缩小让位（避免压住下方可点行），停手 0.5s 复原
  var tuckTimer = null, tucking = false;
  window.addEventListener("scroll", function () {
    if (!tucking) { fab.classList.add("tucked"); tucking = true; }
    clearTimeout(tuckTimer);
    tuckTimer = setTimeout(function () { fab.classList.remove("tucked"); tucking = false; }, 500);
  }, { passive: true });

  var ov = document.createElement("div");
  ov.className = "ss-ov";
  ov.innerHTML = '<div class="ss-panel" role="dialog" aria-modal="true" aria-label="全站搜索">' +
    '<div class="ss-inbar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4.2-4.2"></path></svg>' +
    '<input class="ss-input" id="ssInput" type="search" placeholder="搜考点、题目、笔记（如 异方差、Q42、2.4.3、弹性）…" autocomplete="off" spellcheck="false">' +
    '<span class="ss-kbd">ESC</span></div>' +
    '<div class="ss-res" id="ssRes"></div>' +
    '<div class="ss-foot"><span>↑↓ 选择 · Enter 打开</span><span id="ssCount"></span></div></div>';
  document.body.appendChild(ov);

  var input = ov.querySelector("#ssInput");
  var resBox = ov.querySelector("#ssRes");
  var countBox = ov.querySelector("#ssCount");
  var items = [], active = 0;

  function renderList(rows, q) {
    items = rows; active = 0;
    if (!q) {
      resBox.innerHTML = '<div class="ss-empty">输入关键词开始搜索：考点编号（2.4.3）、题号（Q42）、概念（异方差）都可以。</div>';
      countBox.textContent = "共 " + (KPS.length + SECTIONS.length + QS.length) + " 条索引";
      return;
    }
    if (!rows.length) {
      resBox.innerHTML = '<div class="ss-empty">没找到「' + esc(q) + '」。换个说法试试，或只输入关键词的一部分。</div>';
      countBox.textContent = "0 条结果";
      return;
    }
    var html = "", lastKind = "";
    rows.forEach(function (r, i) {
      if (r.kind !== lastKind) {
        lastKind = r.kind;
        html += '<div class="ss-grp">' + (r.kind === "kp" ? "考点" : r.kind === "sec" ? "笔记小节" : "题目") + "</div>";
      }
      var tag = r.kind === "kp" ? r.code : "Ch." + CH_NUM[r.ch] + (r.kind === "q" ? " · Q" + r.id : "");
      var main = r.kind === "q" ? snippet(r.text, r.tokens, 110) : mark(r.kind === "kp" ? r.title : r.text, r.tokens);
      var go = r.kind === "kp" ? "去刷此考点" : r.kind === "sec" ? "看笔记" : (r.type || "题目");
      html += '<div class="ss-row' + (i === 0 ? " act" : "") + '" data-i="' + i + '"><span class="ss-tag">' + esc(tag) + "</span>" +
        '<span class="ss-main">' + main + "</span><span class=\"ss-go\">" + esc(go) + "</span></div>";
    });
    resBox.innerHTML = html;
    countBox.textContent = rows.length + " 条结果";
    resBox.querySelectorAll(".ss-row").forEach(function (el) {
      el.addEventListener("mousedown", function (e) { e.preventDefault(); go(Number(el.dataset.i)); });
    });
  }

  function go(i) {
    var r = items[i];
    if (!r) return;
    location.href = hrefOf(r);
  }
  function move(d) {
    if (!items.length) return;
    var rows = resBox.querySelectorAll(".ss-row");
    if (rows.length) rows[active].classList.remove("act");
    active = (active + d + items.length) % items.length;
    if (rows.length) { rows[active].classList.add("act"); rows[active].scrollIntoView({ block: "nearest" }); }
  }
  function open() {
    ov.classList.add("open");
    renderList(items.length ? items : [], "");
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() { ov.classList.remove("open"); }
  function isOpen() { return ov.classList.contains("open"); }

  var timer = null;
  input.addEventListener("input", function () {
    var v = input.value;
    clearTimeout(timer);
    timer = setTimeout(function () { renderList(search(v), v.trim()); }, 90);
  });
  fab.addEventListener("click", open);
  ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });

  document.addEventListener("keydown", function (e) {
    var tag = (document.activeElement && document.activeElement.tagName || "").toUpperCase();
    var typing = ["INPUT", "TEXTAREA", "SELECT"].indexOf(tag) >= 0 || (document.activeElement && document.activeElement.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); isOpen() ? close() : open(); return; }
    if (e.key === "/" && !typing && !isOpen()) { e.preventDefault(); open(); return; }
    if (!isOpen()) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); move(-1); return; }
    if (e.key === "Enter") { e.preventDefault(); go(active); return; }
  }, true);
})();