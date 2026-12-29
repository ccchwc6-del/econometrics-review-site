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
'#v136-strip{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;margin:0 0 10px;padding:7px 14px;background:linear-gradient(90deg,#fdf6ec,#fffaf2);border:1px solid #eadfce;border-radius:999px;font-size:12.5px;line-height:1.5;color:#8a7a6a;box-shadow:0 1px 4px rgba(168,83,47,.05)}'+
'#v136-strip b{color:#a8532f;font-size:14px}#v136-strip a{color:#cc785c;font-weight:600;text-decoration:none;white-space:nowrap}#v136-strip a:hover{text-decoration:underline}'+
'#v136-strip .sep{color:#e2cfc2}#v136-strip .last{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'#v136-strip .bk{margin-left:auto;display:inline-flex;align-items:center;gap:2px;white-space:nowrap}'+
'#v136-strip .bk button{border:0;background:none;color:#b09a86;font-size:12px;cursor:pointer;padding:2px 4px;border-radius:6px}'+
'#v136-strip .bk button:hover{color:#a8532f;background:#faf0e3}'+
'@media(max-width:819px){#v136-strip{border-radius:14px;padding:7px 12px;gap:4px 10px;font-size:12px}#v136-strip .last{max-width:150px}#v136-strip .bk{margin-left:0}}'+
'@media print{#v133-nav,#v133-count,#v133-bar,#v136-strip{display:none!important}}';
document.head.appendChild(css);

function exportBackup(){
  var data={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);data[k]=localStorage.getItem(k)}}catch(e){}
  var blob=new Blob([JSON.stringify({v:'1.36',date:new Date().toISOString(),data:data},null,1)],{type:'application/json'});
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
  /* 继续上次：记录位置（首页合并进顶部信息条，不再单独一条） */
  var lastPos=null;
  try{
    var last=JSON.parse(localStorage.getItem('wf_last_pos')||'null');
    if(page==='index.html'&&last&&last.url&&last.url!==location.href&&Date.now()-last.t<7*864e5)lastPos=last;
    if(page!=='index.html')localStorage.setItem('wf_last_pos',JSON.stringify({url:location.href,title:document.title.replace('复习总站 · ',''),t:Date.now()}));
  }catch(e){}
  /* 首页：一条紧凑信息条 = 倒计时 + 今日任务 + 继续上次 + 备份小入口（可关闭） */
  if(page==='index.html'){
    var fm=days('2027-01-08'),ec=days('2027-01-11');
    var html='<span>财管剩 <b>'+fm+'</b> 天 · 计量剩 <b>'+ec+'</b> 天</span><span class="sep">|</span>'+
      '<span>今日 <a href="'+root+'sprint.html">冲刺卷</a> · <a href="review.html">复习20题</a> · <a href="mistakes.html">清错题</a></span>';
    if(lastPos)html+='<span class="sep">|</span><span class="last" title="'+lastPos.title+'">继续上次 '+lastPos.title+'</span><a href="'+lastPos.url+'">接着学 →</a>';
    var lastB=0,bkOff=0;try{lastB=+localStorage.getItem('wf_last_backup')||0;bkOff=+localStorage.getItem('wf_backup_dismiss')||0}catch(e){}
    var bd=lastB?Math.floor((Date.now()-lastB)/864e5):null;
    var showBk=(bd===null||bd>=3)&&Date.now()-bkOff>3*864e5;
    if(showBk)html+='<span class="bk" title="进度只存本机，'+(bd===null?'还没备份过':'已 '+bd+' 天没备份')+'，换手机/清缓存会丢"><button type="button" class="bk-go">⬇ 备份进度</button><button type="button" class="bk-x" aria-label="关闭备份提醒">×</button></span>';
    var c=el('<div id="v136-strip">'+html+'</div>');
    if(showBk){
      c.querySelector('.bk-go').onclick=function(){exportBackup();var s=c.querySelector('.bk');if(s)s.remove();layoutTop()};
      c.querySelector('.bk-x').onclick=function(){try{localStorage.setItem('wf_backup_dismiss',String(Date.now()))}catch(e){}var s=c.querySelector('.bk');if(s)s.remove();layoutTop()};
    }
    topInsert(c);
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
