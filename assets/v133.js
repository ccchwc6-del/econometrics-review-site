/* v1.33 全站增强：倒计时/今日任务/底部导航/备份提醒/继续上次/错题原因标签/默认列表/信息折叠 */
(function(){
"use strict";
var isFM=location.pathname.indexOf('/subjects/fm/')>=0;
var root=isFM?'../../':'./';
var page=location.pathname.split('/').pop()||'index.html';
function days(d){var t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(d+'T00:00:00')-t)/864e5)}
function el(html){var d=document.createElement('div');d.innerHTML=html;return d.firstElementChild}
var css=document.createElement('style');css.textContent=
'#v133-topwrap{position:relative;z-index:15;padding:2px 36px 0;pointer-events:auto}'+'@media(max-width:819px){#v133-topwrap{padding:2px 18px 0}}'+'html.v133-has-top.view-list #listView{padding-top:20px}'+'#v133-count{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px;padding:10px 12px;background:#fdf6ec;border:1px solid #eadfce;border-radius:10px;font-size:13px;color:#6c6a64}'+
'#v133-count b{color:#a8532f;font-size:16px}#v133-count a{color:#cc785c;font-weight:600;text-decoration:none}'+
'#v133-nav{display:none}@media(max-width:819px){#v133-nav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:900;background:rgba(250,249,245,.97);border-top:1px solid #e6dfd8;padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px))}'+
'#v133-nav a{flex:1;text-align:center;font-size:12px;color:#665650;text-decoration:none;padding:6px 0;border-radius:8px}#v133-nav a.on{color:#a8532f;font-weight:700;background:#faf0e3}body{padding-bottom:64px}}'+
'#v133-bar{margin:0 0 8px;padding:9px 12px;background:#fff;border:1px solid #e6dfd8;border-radius:10px;font-size:13px;color:#6c6a64;display:flex;gap:10px;flex-wrap:wrap;align-items:center}'+
'#v133-bar button{border:1px solid #cc785c;background:#cc785c;color:#fff;border-radius:6px;padding:5px 12px;font-size:12.5px;cursor:pointer}'+
'#v133-bar a{color:#cc785c;font-weight:600;text-decoration:none}'+
'.v133-tag{border:1px solid #e2cfc2;background:#fff;color:#a8532f;border-radius:999px;padding:3px 10px;font-size:12px;cursor:pointer;margin:2px}'+
'.v133-tag.on{background:#cc785c;color:#fff}'+
'@media print{#v133-nav,#v133-count,#v133-bar{display:none!important}}';
document.head.appendChild(css);

function exportBackup(){
  var data={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);data[k]=localStorage.getItem(k)}}catch(e){}
  var blob=new Blob([JSON.stringify({v:'1.35',date:new Date().toISOString(),data:data},null,1)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='复习总站进度备份-'+new Date().toISOString().slice(0,10)+'.json';a.click();
  try{localStorage.setItem('wf_last_backup',String(Date.now()))}catch(e){}
}
window.__v133Export=exportBackup;

function mount(){
  var main=document.querySelector('main')||document.body;
  var mast=document.querySelector('.masthead'),wrap=null;
  function layoutTop(){
    if(!mast||!wrap)return;
    wrap.style.marginTop=mast.offsetHeight+'px';
    var g=document.getElementById('galleryView');
    if(g)g.style.height=Math.max(320,window.innerHeight-mast.offsetHeight-wrap.offsetHeight)+'px';
  }
  function topInsert(node){
    if(mast){
      if(!wrap){wrap=document.createElement('div');wrap.id='v133-topwrap';mast.after(wrap);
        document.documentElement.classList.add('v133-has-top');
        window.addEventListener('resize',layoutTop);setTimeout(layoutTop,300);}
      wrap.appendChild(node);layoutTop();
    }else main.insertBefore(node,main.firstChild);
  }
  /* 继续上次：记录位置 */
  try{
    var last=JSON.parse(localStorage.getItem('wf_last_pos')||'null');
    if(page==='index.html'&&last&&last.url&&last.url!==location.href&&Date.now()-last.t<7*864e5){
      var bar=el('<div id="v133-bar"><span>继续上次：'+last.title+'</span><a href="'+last.url+'">接着学 →</a></div>');
      topInsert(bar);
    }
    if(page!=='index.html')localStorage.setItem('wf_last_pos',JSON.stringify({url:location.href,title:document.title.replace('复习总站 · ',''),t:Date.now()}));
  }catch(e){}
  /* 首页：倒计时+今日任务+备份提醒 */
  if(page==='index.html'){
    var fm=days('2027-01-08'),ec=days('2027-01-11');
    var c=el('<div id="v133-count"><span>财务管理考试剩 <b>'+fm+'</b> 天</span><span>计量经济学考试剩 <b>'+ec+'</b> 天</span>'+
      '<span>今日任务：<a href="'+root+'sprint.html">冲刺卷/简答自测</a> · <a href="review.html">今日复习20题</a> · <a href="mistakes.html">清错题</a></span></div>');
    topInsert(c);
    var lastB=0;try{lastB=+localStorage.getItem('wf_last_backup')||0}catch(e){}
    var bd=lastB?Math.floor((Date.now()-lastB)/864e5):null;
    if(bd===null||bd>=3){
      var b=el('<div id="v133-bar"><span>⚠️ 进度只存本机，'+(bd===null?'还没备份过':'已 '+bd+' 天没备份')+'，换手机/清缓存会丢。</span><button type="button">一键导出备份</button></div>');
      b.querySelector('button').onclick=exportBackup;
      topInsert(b);
    }
    /* 默认列表视图（记住选择） */
    try{
      var pref=localStorage.getItem('wf_home_view');
      var navL=document.getElementById('navList'),navG=document.getElementById('navGallery');
      if(navL&&navG){
        navL.addEventListener('click',function(){try{localStorage.setItem('wf_home_view','list')}catch(e){}});
        navG.addEventListener('click',function(){try{localStorage.setItem('wf_home_view','gallery')}catch(e){}});
        if(pref!=='gallery')setTimeout(function(){navL.click()},50);
      }
    }catch(e){}
    /* 信息降噪：长段落折叠 */
    document.querySelectorAll('main p').forEach(function(p){
      if(p.textContent.length>180&&!p.dataset.v133){
        p.dataset.v133=1;var full=p.innerHTML;p.innerHTML=p.textContent.slice(0,90)+'… <a href="#" style="color:#cc785c">展开</a>';
        p.querySelector('a').onclick=function(ev){ev.preventDefault();p.innerHTML=full};
      }
    });
  }
  /* 错题原因标签（错题页） */
  if(page==='mistakes.html'){
    var tags=['概念不清','计算粗心','公式记错','审题失误'];
    var store={};try{store=JSON.parse(localStorage.getItem('wf_reason_tags')||'{}')}catch(e){}
    var box=el('<div id="v133-bar"><span>错题原因统计：</span></div>');
    function render(){
      var cnt={};Object.values(store).forEach(function(v){cnt[v]=(cnt[v]||0)+1});
      box.innerHTML='<span>错题原因统计：'+(tags.map(function(t){return t+' '+(cnt[t]||0)}).join(' · '))+'</span><span style="color:#999">在下方错题卡片上点标签归类（点题目区域下方按钮）</span>';
    }
    render();main.insertBefore(box,main.firstChild);
    var obs=new MutationObserver(function(){
      document.querySelectorAll('.m-card[data-key]:not([data-v133t]),[data-qkey]:not([data-v133t])').forEach(function(card){
        card.dataset.v133t=1;var key=card.getAttribute('data-key')||card.getAttribute('data-qkey');
        var row=document.createElement('div');row.style.margin='6px 0';
        tags.forEach(function(t){
          var btn=document.createElement('button');btn.type='button';btn.className='v133-tag'+(store[key]===t?' on':'');btn.textContent=t;
          btn.onclick=function(ev){ev.stopPropagation();if(store[key]===t)delete store[key];else store[key]=t;
            try{localStorage.setItem('wf_reason_tags',JSON.stringify(store))}catch(e){}
            row.querySelectorAll('.v133-tag').forEach(function(x){x.classList.toggle('on',x.textContent===store[key])});render();};
          row.appendChild(btn);
        });
        card.appendChild(row);
      });
    });
    obs.observe(main,{childList:true,subtree:true});
  }
  /* 手机底部导航 */
  var items=[['今日复习','review.html'],['刷题','exam.html'],['错题','mistakes.html'],['冲刺',root+'sprint.html'],['看板','stats.html']];
  var nav=document.createElement('nav');nav.id='v133-nav';nav.setAttribute('aria-label','底部导航');
  nav.innerHTML=items.map(function(it){return '<a href="'+it[1]+'"'+(page===it[1]?' class="on"':'')+'>'+it[0]+'</a>'}).join('');
  document.body.appendChild(nav);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
