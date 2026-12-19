(function(){
'use strict';
var PDF='guideline.pdf';
/* 원본 PDF를 같은 사이트에 올려도 되는지 정해지기 전에는 false. true로 바꾸고 assets/guideline.pdf를 넣으면 쪽수 링크가 살아납니다. */
var PDF_ON=true;
var root=document.documentElement;
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
if(!PDF_ON){Array.prototype.slice.call(document.querySelectorAll('a[href*="guideline.pdf"]')).forEach(function(a){var sp=document.createElement('span');sp.className=a.className.replace('pg','pg-off');sp.innerHTML=a.innerHTML;a.replaceWith(sp)})}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}

/* ---------- 토스트 ---------- */
function toast(msg){
  var box=$('#toasts'),t=document.createElement('div');t.className='toast';t.textContent=msg;box.appendChild(t);
  setTimeout(function(){t.classList.add('out');setTimeout(function(){t.remove()},1000)},2600);
}

/* ---------- 글자 크기 ---------- */
var scale=parseFloat(store('fs'))||1;
function setScale(s,say){scale=Math.max(.9,Math.min(1.5,Math.round(s*100)/100));root.style.setProperty('--scale',scale);store('fs',String(scale));if(say)toast('글자 크기 '+Math.round(scale*100)+'%')}
setScale(scale);
$('#fs-up').onclick=function(){setScale(scale+.1,1)};
$('#fs-down').onclick=function(){setScale(scale-.1,1)};

/* ---------- 움직임 ---------- */
var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
var saved=store('motion');
var motionOn=saved===null?!mq.matches:saved==='on';
function applyMotion(){
  root.classList.toggle('no-motion',!motionOn);
  var b=$('#motion');b.setAttribute('aria-checked',motionOn?'true':'false');
  $('#motion-text').textContent=motionOn?'움직임 켜짐 ●':'움직임 꺼짐 ○';
}
applyMotion();
$('#motion').onclick=function(){motionOn=!motionOn;store('motion',motionOn?'on':'off');applyMotion();toast(motionOn?'움직임 효과를 켰습니다':'움직임 효과를 껐습니다')};
mq.addEventListener&&mq.addEventListener('change',function(e){if(store('motion')===null){motionOn=!e.matches;applyMotion()}});

/* ---------- 탭 ---------- */
function activateTab(tab,focus){
  var list=tab.parentNode;
  $$('[role="tab"]',list).forEach(function(t){
    var on=t===tab;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;
    var p=document.getElementById(t.getAttribute('aria-controls'));if(p)p.hidden=!on;
  });
  if(focus)tab.focus();
}
$$('.tabs').forEach(function(list){
  var tabs=$$('[role="tab"]',list);
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){activateTab(t)});
    t.addEventListener('keydown',function(e){
      var n=null;
      if(e.key==='ArrowRight')n=tabs[(i+1)%tabs.length];
      else if(e.key==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];
      else if(e.key==='Home')n=tabs[0];else if(e.key==='End')n=tabs[tabs.length-1];
      if(n){e.preventDefault();activateTab(n,true)}
    });
  });
});

/* ---------- 필터 (가치 / 대상 / 학교급·대상) ---------- */
function pressGroup(btn,sel){$$(sel,btn.parentNode).forEach(function(b){b.setAttribute('aria-pressed',b===btn)})}
$$('.value-filter button').forEach(function(b){b.onclick=function(){
  var ch=b.closest('.chapter');ch.dataset.vf=b.dataset.vf;pressGroup(b,'button');
}});
$$('.role-filter button').forEach(function(b){b.onclick=function(){
  var sec=b.closest('.tabpanel');pressGroup(b,'button');
  $$('details.item',sec).forEach(function(d){d.classList.toggle('role-hide',!!b.dataset.rf&&d.dataset.role!==b.dataset.rf)});
}});
function setMatrix(mx,key,val){
  mx.dataset[key]=val;
  $$('[data-set="'+key+'"]',mx).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.v===val)});
}
$$('[data-matrix]').forEach(function(mx){
  mx.dataset.level='고';mx.dataset.role='교사';
  $$('[data-set]',mx).forEach(function(b){b.onclick=function(){setMatrix(mx,b.dataset.set,b.dataset.v)}});
});

/* ---------- 핵심 10 모두 펼치기 ---------- */
var allBtn=$('#t10-all');
allBtn.onclick=function(){
  var open=allBtn.getAttribute('aria-pressed')!=='true';
  $$('.tcard').forEach(function(d){d.open=open});
  allBtn.setAttribute('aria-pressed',open);$('span',allBtn).textContent=open?'모두 접기':'모두 펼치기';
};

/* ---------- 요소로 이동 (펼치기 포함) ---------- */
function reveal(id){
  var el=document.getElementById(id);if(!el)return false;
  var n=el;
  while(n&&n!==document.body){
    if(n.tagName==='DETAILS')n.open=true;
    if(n.classList&&n.classList.contains('tabpanel')){var tab=document.getElementById(n.getAttribute('aria-labelledby'));if(tab)activateTab(tab)}
    if(n.classList&&n.classList.contains('mx-block')){var mx=n.closest('[data-matrix]');setMatrix(mx,'level',n.dataset.level);setMatrix(mx,'role',n.dataset.role)}
    if(n.classList&&n.classList.contains('role-hide'))n.classList.remove('role-hide');
    n=n.parentNode;
  }
  var ch=el.closest('.chapter');
  if(ch&&ch.dataset.vf){ch.dataset.vf='';$$('.value-filter button',ch).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.vf==='')})}
  if(el.tagName==='DETAILS')el.open=true;
  requestAnimationFrame(function(){
    el.scrollIntoView({behavior:motionOn?'smooth':'auto',block:'start'});
    el.classList.remove('hl');void el.offsetWidth;el.classList.add('hl');
    var f=el.querySelector('summary')||el;if(!f.hasAttribute('tabindex')&&f.tagName!=='SUMMARY')f.setAttribute('tabindex','-1');
    try{f.focus({preventScroll:true})}catch(e){}
  });
  return true;
}
function fromHash(){
  var h=decodeURIComponent(location.hash.slice(1));
  if(!h)return;
  var el=document.getElementById(h);
  if(el&&(el.closest('details')||el.closest('.tabpanel')||el.closest('.mx-block'))&&!/^c\d$/.test(h))reveal(h);
}
window.addEventListener('hashchange',fromHash);fromHash();

/* ---------- 검색 ---------- */
var DATA=JSON.parse($('#search-data').textContent);
DATA.forEach(function(d){d._t=(d.title+' '+d.chap+' '+d.path).toLowerCase();d._b=(d.text||'').toLowerCase()});
var box=$('#searchbox'),input=$('#q'),panel=$('#search-panel'),list=$('#results'),empty=$('#search-empty'),toggle=$('#search-toggle');
var SUGGEST=['개인정보','생활기록부','딥페이크','사전 동의','고영향 AI','할루시네이션','평가','학부모'];
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hl(text,toks){
  var out=esc(text);
  toks.forEach(function(t){if(!t)return;var re=new RegExp('('+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig');out=out.replace(re,'<mark>$1</mark>')});
  return out;
}
function openSearch(){
  box.classList.add('open');toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','검색 닫기');
  panel.hidden=false;input.setAttribute('aria-expanded','true');input.focus();input.select();run();
}
function closeSearch(){
  box.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','검색 열기');
  panel.hidden=true;input.setAttribute('aria-expanded','false');
}
toggle.onclick=function(){box.classList.contains('open')?closeSearch():openSearch()};
function suggestHtml(msg){
  return '<p>'+msg+'</p><div class="chips">'+SUGGEST.map(function(s){return '<button type="button" data-s="'+s+'">'+s+'</button>'}).join('')+'</div>';
}
function run(){
  var q=input.value.trim().toLowerCase();list.innerHTML='';
  if(!q){empty.innerHTML=suggestHtml('이런 말로 찾아보세요.');return}
  var toks=q.split(/\s+/).filter(Boolean),res=[];
  DATA.forEach(function(d){
    var s=0,ok=toks.every(function(t){
      var inT=d._t.indexOf(t)>-1,inB=d._b.indexOf(t)>-1;
      if(inT)s+=5;if(inB)s+=1;return inT||inB});
    if(ok)res.push({d:d,s:s});
  });
  res.sort(function(a,b){return b.s-a.s});
  if(!res.length){empty.innerHTML=suggestHtml('‘'+esc(input.value.trim())+'’에 맞는 내용이 없습니다. 다른 말로 찾아보세요.');return}
  empty.innerHTML='<p class="r-path">'+res.length+'개 결과'+(res.length>12?' 중 위 12개':'')+'</p>';
  res.slice(0,12).forEach(function(r,i){
    var d=r.d,txt=d.text||'',pos=-1;
    toks.some(function(t){pos=txt.toLowerCase().indexOf(t);return pos>-1});
    var snip=pos>-1?txt.slice(Math.max(0,pos-30),pos+90):txt.slice(0,110);
    if(pos>30)snip='…'+snip;
    var li=document.createElement('li');li.setAttribute('role','option');li.id='r'+i;
    var pg=(PDF_ON&&d.page)?'<a class="pdf" href="'+PDF+'#page='+d.page+'" target="_blank" rel="noopener">원문 p.'+d.page+' 보기 ↗</a>':'';
    li.innerHTML='<a href="#'+d.id+'" data-id="'+d.id+'"><div class="r-path">'+esc(d.chap)+' › '+esc(d.path)+'</div><div class="r-title">'+hl(d.title,toks)+'</div>'+(snip?'<div class="r-snip">'+hl(snip,toks)+'</div>':'')+'</a><div class="r-foot" style="padding:0 .8rem .5rem"><span>'+(d.pages?'원문 p.'+esc(d.pages):'')+'</span>'+pg+'</div>';
    list.appendChild(li);
  });
}
input.addEventListener('input',run);
panel.addEventListener('click',function(e){
  var c=e.target.closest('[data-s]');if(c){input.value=c.dataset.s;run();input.focus();return}
  var a=e.target.closest('a[data-id]');
  if(a){e.preventDefault();closeSearch();history.replaceState(null,'','#'+a.dataset.id);reveal(a.dataset.id)}
});
input.addEventListener('keydown',function(e){
  var items=$$('li',list),cur=items.findIndex(function(l){return l.getAttribute('aria-selected')==='true'});
  if(e.key==='Escape'){closeSearch();toggle.focus()}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();if(!items.length)return;
    var n=e.key==='ArrowDown'?Math.min(items.length-1,cur+1):Math.max(0,cur-1);
    items.forEach(function(l){l.removeAttribute('aria-selected')});items[n].setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',items[n].id);items[n].scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'){
    var s=items[cur>-1?cur:0];if(s){e.preventDefault();var a=$('a[data-id]',s);closeSearch();history.replaceState(null,'','#'+a.dataset.id);reveal(a.dataset.id)}
  }
});
document.addEventListener('click',function(e){if(box.classList.contains('open')&&!box.contains(e.target))closeSearch()});
document.addEventListener('keydown',function(e){
  if(e.key==='/'&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();openSearch()}
});

/* ---------- 부록 버튼 ---------- */
$$('.dl').forEach(function(b){
  var f=b.dataset.file;
  if(f){b.replaceWith(Object.assign(document.createElement('a'),{className:'btn btn-line sm dl',href:f,download:'',innerHTML:'<span>내려받기</span><b class="arr">↓</b>'}));return}
  b.setAttribute('aria-disabled','true');
  b.onclick=function(){toast('이 파일은 아직 연결되지 않았습니다. 위의 자료 폴더에서 받아 주세요.')};
});

/* ---------- 머리 기울기 (마우스만, 움직임 켜짐일 때) ----------
   홈: 마우스가 올라간 철학자가 원 밖으로 튀어나와 커지고 이름표가 뜹니다.
   챕터: 철학자 이미지가 마우스가 있는 쪽(360도 어느 방향이든)을 바라보듯 기웁니다. 입체 모델이 아니라 평면 이미지의 기울임입니다. */
function resetVars(zone){$$('img',zone).forEach(function(im){['--tx','--ty','--rot','--ry','--rx','--rz'].forEach(function(p){im.style.removeProperty(p)})})}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
$$('.heads').forEach(function(zone){
  zone.addEventListener('pointermove',function(e){
    if(!motionOn||e.pointerType!=='mouse')return;
    var r=zone.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    $$('img',zone).forEach(function(im){im.style.setProperty('--tx',(x*10)+'px');im.style.setProperty('--ty',(y*8)+'px');im.style.setProperty('--rot',(x*5)+'deg')});
  });
  zone.addEventListener('pointerleave',function(){resetVars(zone)});
});
$$('.ch-hero').forEach(function(zone){
  var im=$('.ch-fig img',zone);if(!im)return;
  zone.addEventListener('pointermove',function(e){
    if(!motionOn||e.pointerType!=='mouse')return;
    var r=im.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    var dx=clamp((e.clientX-cx)/(window.innerWidth*.45),-1,1),dy=clamp((e.clientY-cy)/(window.innerHeight*.45),-1,1);
    im.style.setProperty('--ry',(dx*38)+'deg');
    im.style.setProperty('--rx',(-dy*28)+'deg');
    im.style.setProperty('--rz',(dx*-dy*4)+'deg');
    im.style.setProperty('--tx',(dx*14)+'px');
    im.style.setProperty('--ty',(dy*10)+'px');
  });
  zone.addEventListener('pointerleave',function(){resetVars(zone)});
});


/* ---------- 휴대폰: 처음 보일 때 차례로 튀어나오고, 누르면 튀어나온 뒤 한 번 더 누르면 이동 ---------- */
(function(){
  var heads=$('#heads');if(!heads)return;
  var list=$$('.head',heads),lastType='mouse',timer=null;
  function clearPop(){list.forEach(function(h){h.classList.remove('is-pop')})}
  heads.addEventListener('pointerdown',function(e){lastType=e.pointerType});
  list.forEach(function(h){
    h.addEventListener('click',function(e){
      if(lastType==='mouse')return;
      if(!h.classList.contains('is-pop')){e.preventDefault();clearPop();h.classList.add('is-pop');clearTimeout(timer)}
    });
  });
  document.addEventListener('pointerdown',function(e){if(!heads.contains(e.target))clearPop()});
  if(!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(en){
    if(!en[0].isIntersecting)return;io.disconnect();
    if(!motionOn||!window.matchMedia('(hover:none)').matches)return;
    var i=0;(function step(){
      clearPop();if(i>=list.length)return;
      list[i].classList.add('is-pop');i++;timer=setTimeout(step,1100);
    })();
    setTimeout(function(){if(timer){clearTimeout(timer)}},list.length*1100+200);
    setTimeout(clearPop,list.length*1100+1100);
  },{threshold:.5});
  io.observe(heads);
})();


/* ---------- 마우스 휠 한 번에 다음 구역으로 정확히 이동 ---------- */
(function(){
  var stops=[].concat($$('.hero'),$$('.scratch-scene'),$$('.top10'),$$('.directory'),$$('.ch-hero'),$$('.ch-body'),$$('.appendix'),$$('.site-footer'));
  if(!stops.length)return;
  var head=$('.site-header'),locked=false,lastT=0,lastD=0,unlock=null;
  function hh(){return head?head.offsetHeight:0}
  function ys(){return stops.map(function(e){return Math.max(0,Math.round(e.getBoundingClientRect().top+window.pageYOffset-hh()))}).sort(function(a,b){return a-b})}
  function go(y){
    locked=true;clearTimeout(unlock);
    window.scrollTo({top:y,behavior:motionOn?'smooth':'auto'});
    unlock=setTimeout(function(){locked=false},motionOn?850:150);
  }
  window.addEventListener('wheel',function(e){
    if(e.ctrlKey||e.shiftKey||e.deltaX&&Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    if(window.matchMedia('(max-width:700px)').matches)return;
    var t=e.target;
    if(t.closest&&t.closest('.search-panel,textarea,input,select,[data-nosnap]'))return;
    var dy=e.deltaY;if(!dy)return;
    var now=Date.now(),gap=now-lastT,prev=lastD;lastT=now;lastD=Math.abs(dy);
    if(locked){e.preventDefault();return}
    if(gap<90&&Math.abs(dy)<=prev){e.preventDefault();return}
    var y=window.pageYOffset,vh=window.innerHeight,list=ys(),i,target=null,page=vh-hh()-48;
    if(dy>0){
      for(i=0;i<list.length;i++){if(list[i]>y+6){target=list[i]<=y+page+170?list[i]:y+page;break}}
    }else{
      for(i=list.length-1;i>=0;i--){if(list[i]<y-6){target=list[i]>=y-page-170?list[i]:y-page;break}}
      if(target===null&&y>6)target=Math.max(0,y-page);
    }
    if(target===null)return;
    e.preventDefault();go(target);
  },{passive:false});
})();

/* ---------- 긁어서 드러내기 ---------- */
(function(){
  var cv=$('#scratch-canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
  var hidden=$('#hidden-message'),status=$('#scratch-status'),help=$('#scratch-help');
  var revealed=false,drag=false,last=null;
  function paint(){
    var r=cv.getBoundingClientRect();if(!r.width)return;
    var d=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);
    ctx.setTransform(d,0,0,d,0,0);ctx.globalCompositeOperation='source-over';
    if(revealed){ctx.clearRect(0,0,r.width,r.height);return}
    ctx.fillStyle='#FF5100';ctx.fillRect(0,0,r.width,r.height);
    ctx.strokeStyle='rgba(23,23,23,.16)';ctx.lineWidth=1;
    for(var x=-r.height;x<r.width;x+=10){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+r.height,r.height);ctx.stroke()}
    ctx.fillStyle='#171717';ctx.font='900 '+Math.min(24,Math.max(14,r.width/24))+'px system-ui,sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('←  긁어 보세요  →',r.width/2,r.height/2);
    ctx.strokeStyle='#000';ctx.fillStyle='#000';ctx.globalCompositeOperation='destination-out';
  }
  function done(){revealed=true;drag=false;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,cv.width,cv.height);cv.style.pointerEvents='none';
    hidden.setAttribute('aria-hidden','false');status.textContent='공개된 문구: 교육의 본질에';help.textContent='지금 우리는 교육의 본질에 집중해야 할 때.'}
  function stroke(e){
    var r=cv.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};
    ctx.beginPath();ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=56;
    if(last){ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke()}else{ctx.arc(p.x,p.y,28,0,Math.PI*2);ctx.fill()}
    last=p;
  }
  function check(){
    var d=ctx.getImageData(0,0,cv.width,cv.height).data,g=0,t=0;
    for(var i=3;i<d.length;i+=64){t++;if(d[i]<20)g++}
    if(g/t>.62)done();
  }
  cv.addEventListener('pointerdown',function(e){if(revealed)return;drag=true;last=null;cv.setPointerCapture(e.pointerId);stroke(e)});
  cv.addEventListener('pointermove',function(e){if(drag)stroke(e)});
  cv.addEventListener('pointerup',function(){if(!drag)return;drag=false;last=null;check()});
  cv.addEventListener('pointercancel',function(){drag=false;last=null});
  $('#reveal').onclick=done;
  $('#scratch-reset').onclick=function(){revealed=false;cv.style.pointerEvents='auto';hidden.setAttribute('aria-hidden','true');status.textContent='문구를 다시 가렸습니다.';help.textContent='가운데 영역을 긁어 보세요.';paint()};
  if('ResizeObserver' in window)new ResizeObserver(paint).observe(cv);else window.addEventListener('resize',paint);
  paint();
})();
})();
