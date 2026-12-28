/* v1.23 ultimate: dark mode + floating stack guard (shared both subjects) */
(function(){
  var KEY="review_site_theme";
  function apply(v){document.documentElement.setAttribute("data-theme",v);
    var b=document.getElementById("ultThemeBtn"); if(b){b.textContent=v==="dark"?"☀️":"🌙";b.setAttribute("aria-label",v==="dark"?"切换浅色":"切换深色");}}
  var saved=null; try{saved=localStorage.getItem(KEY);}catch(e){}
  apply(saved||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
  document.addEventListener("DOMContentLoaded",function(){
    var b=document.createElement("button"); b.id="ultThemeBtn"; b.type="button"; b.className="ult-theme-btn";
    b.addEventListener("click",function(){var v=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";
      try{localStorage.setItem(KEY,v);}catch(e){} apply(v);});
    document.body.appendChild(b); apply(document.documentElement.getAttribute("data-theme"));
  });
})();

/* v1.24 page transition: fade out/in + link prefetch + scroll restore on back */
(function(){
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function internal(a){
    if(!a || !a.getAttribute) return null;
    var href=a.getAttribute("href");
    if(!href || href.charAt(0)==="#" || /^(mailto:|tel:|javascript:)/i.test(href)) return null;
    if(a.target && a.target!=="_self") return null;
    if(a.hasAttribute("download")) return null;
    var u; try{u=new URL(a.href, location.href);}catch(e){return null;}
    if(u.origin!==location.origin) return null;
    if(u.pathname===location.pathname && u.search===location.search) return null; /* same page anchor */
    return u;
  }
  /* 2) prefetch on hover / touch / focus, once per URL */
  var prefetched={};
  function prefetch(a){
    var u=internal(a); if(!u || prefetched[u.href]) return;
    prefetched[u.href]=1;
    var l=document.createElement("link");
    l.rel="prefetch"; l.href=u.href; l.as="document";
    document.head.appendChild(l);
  }
  ["mouseover","touchstart","focusin"].forEach(function(ev){
    document.addEventListener(ev,function(e){
      var a=e.target.closest?e.target.closest("a[href]"):null;
      if(a) prefetch(a);
    },{passive:true});
  });
  /* 3) scroll position: save per URL, restore only on back/forward */
  var SKEY="review_site_scroll:"+location.pathname+location.search;
  var ticking=false;
  function saveScroll(){
    try{sessionStorage.setItem(SKEY,String(window.scrollY||0));}catch(e){}
  }
  window.addEventListener("scroll",function(){
    if(ticking) return; ticking=true;
    requestAnimationFrame(function(){saveScroll();ticking=false;});
  },{passive:true});
  window.addEventListener("pagehide",saveScroll);
  try{
    var nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
    if(nav && nav.type==="back_forward"){
      if("scrollRestoration" in history) history.scrollRestoration="manual";
      var y=parseInt(sessionStorage.getItem(SKEY)||"0",10);
      if(y>0) requestAnimationFrame(function(){window.scrollTo(0,y);});
    }
  }catch(e){}
  /* 1) fade out before leaving */
  document.addEventListener("click",function(e){
    if(e.defaultPrevented || e.button!==0 || e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    var a=e.target.closest?e.target.closest("a[href]"):null;
    var u=internal(a); if(!u) return;
    saveScroll();
    if(reduced) return;
    e.preventDefault();
    document.body.classList.add("page-leaving");
    setTimeout(function(){location.href=u.href;},160);
  });
  /* bfcache restore: clear leaving state */
  window.addEventListener("pageshow",function(e){
    if(e.persisted) document.body.classList.remove("page-leaving");
  });
})();
