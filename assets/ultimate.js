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
