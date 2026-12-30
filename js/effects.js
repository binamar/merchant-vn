/* =========================================================
   التاجر — طبقة المؤثرات البصرية «دفتر دافئ»
   ملف إضافي فوق ui.js: لا يغيّر النصوص ولا منطق الاختيارات ولا الصوت
   ولا تعريفات ألوان الثيمات. يكشف فقط window.Fx للخطّافات الموجودة في ui.js.
   - انقلاب صفحة عند دخول المشهد (~540ms)
   - توهّج المتحدث بلون اسمه (--spk-rgb) وإخفات الآخرين
   - جزيئات غبار/جمر دافئة خفيفة في القائمة والمشهد والنهاية
   - بطاقة كشف الدليل/السرّ بطابع «وُجد» / «سِرّ»
   - موجة لمس على الاختيارات
   - رجّة قصيرة + وميض جمرة للمشاهد المتوترة (من بيانات tension الموجودة)
   يحترم prefers-reduced-motion و«حركة الشخصيات» (body.no-motion).
   ========================================================= */
'use strict';
(function(){
  var app = null;
  var TURN_MS = 560;
  var turnEl = null, turnTimer = 0;
  var revealEl = null, revealTimer = 0;
  var lastTension = 0, lastEmberAt = 0;

  function now(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function reduced(){
    try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch(e){ return false; }
  }
  function byId(id){ return document.getElementById(id); }

  /* ---------------- 1) طبقة الجزيئات: غبار وجمر دافئ ---------------- */
  function buildParticles(){
    if(!app || reduced() || byId('fx-particles')) return;
    var layer = el('div','fx-particles'); layer.id='fx-particles'; layer.setAttribute('aria-hidden','true');
    var conf = {
      menu:  {n:16, ember:0.28, op:[0.32,0.78], size:[2,5],   dur:[15,26]},
      game:  {n:9,  ember:0.42, op:[0.20,0.52], size:[2,4.2], dur:[17,28]},
      ending:{n:15, ember:0.34, op:[0.28,0.70], size:[2,4.8], dur:[15,25]}
    };
    Object.keys(conf).forEach(function(mode){
      var c = conf[mode];
      var g = el('div','fx-pgroup'); g.setAttribute('data-for', mode);
      for(var i=0;i<c.n;i++){
        var d = el('span','fx-dust'+(Math.random()<c.ember?' ember':''));
        var sz = c.size[0] + Math.random()*(c.size[1]-c.size[0]);
        var s  = c.dur[0]  + Math.random()*(c.dur[1]-c.dur[0]);
        d.style.setProperty('--x',  (2 + Math.random()*96).toFixed(1)+'%');
        d.style.setProperty('--sz', sz.toFixed(1)+'px');
        d.style.setProperty('--dx', (Math.random()*44 - 22).toFixed(0)+'px');
        d.style.setProperty('--o',  (c.op[0] + Math.random()*(c.op[1]-c.op[0])).toFixed(2));
        d.style.setProperty('--s',  s.toFixed(1)+'s');
        d.style.setProperty('--d',  (-Math.random()*(s+10)).toFixed(1)+'s');
        g.appendChild(d);
      }
      layer.appendChild(g);
    });
    app.appendChild(layer);
  }

  /* يعرف الشاشة الظاهرة لتظهر جزيئاتها فقط */
  function syncScreen(){
    if(!app) return;
    var mode = 'menu';
    var g = byId('screen-game'), e = byId('screen-ending'), m = byId('screen-menu');
    if(e && !e.classList.contains('hidden')) mode = 'ending';
    else if(g && !g.classList.contains('hidden')) mode = 'game';
    else if(m && !m.classList.contains('hidden')) mode = 'menu';
    if(app.getAttribute('data-fx-screen') !== mode) app.setAttribute('data-fx-screen', mode);
  }

  /* ---------------- 2) انقلاب صفحة الدفتر عند دخول المشهد ---------------- */
  function pageTurn(){
    if(!app || reduced()) return;
    clearTimeout(turnTimer);
    if(turnEl && turnEl.parentNode) turnEl.parentNode.removeChild(turnEl);
    var t = el('div','fx-turn'); t.setAttribute('aria-hidden','true');
    var sheet = el('div','fx-turn-sheet');
    sheet.appendChild(el('i','fx-turn-shade'));
    t.appendChild(sheet);
    app.appendChild(t);
    turnEl = t;
    turnTimer = setTimeout(function(){
      if(t.parentNode) t.parentNode.removeChild(t);
      if(turnEl === t) turnEl = null;
    }, TURN_MS);
  }

  /* ---------------- 3) وميض جمرة + رجّة قصيرة للمشاهد المتوترة ---------------- */
  function emberPulse(force){
    if(reduced()) return;
    var top = byId('fx-top'); if(!top) return;
    var n = now();
    if(!force && n - lastEmberAt < 380) return;
    lastEmberAt = n;
    var e = el('div','fx-ember'); e.setAttribute('aria-hidden','true');
    top.appendChild(e);
    setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); }, 780);
  }
  function microShake(){
    if(reduced()) return;
    var st = byId('stage'); if(!st) return;
    if(st.classList.contains('shake') || st.classList.contains('shake-hard') || st.classList.contains('heartbeat')) return;
    st.classList.remove('fx-tense'); void st.offsetWidth; st.classList.add('fx-tense');
    setTimeout(function(){ st.classList.remove('fx-tense'); }, 400);
  }

  /* ---------------- 4) كشف الدليل / السرّ: بطاقة بطابع ---------------- */
  function hideReveal(immediate){
    clearTimeout(revealTimer);
    var r = revealEl; revealEl = null;
    if(!r) return;
    if(immediate){ if(r.parentNode) r.parentNode.removeChild(r); return; }
    r.classList.add('out');
    setTimeout(function(){ if(r.parentNode) r.parentNode.removeChild(r); }, 320);
  }
  function buildReveal(kind, data){
    var wrap = el('div','fx-reveal fx-reveal-'+kind);
    wrap.setAttribute('role','status');
    var stage = el('div','fx-reveal-stage');
    if(kind === 'secret'){
      var rays = el('div','fx-reveal-rays'); rays.setAttribute('aria-hidden','true');
      stage.appendChild(rays);
    }
    var card = el('div','fx-reveal-card');
    var st = el('i','fx-stitch'); st.setAttribute('aria-hidden','true'); card.appendChild(st);
    ['c1','c2','c3','c4'].forEach(function(c){
      var d = el('i','fx-corner '+c); d.setAttribute('aria-hidden','true'); card.appendChild(d);
    });
    var head = el('div','fx-reveal-head');
    var dia = el('i','fx-reveal-dia'); dia.setAttribute('aria-hidden','true'); head.appendChild(dia);
    var kick = el('span','fx-reveal-kicker');
    kick.textContent = (kind === 'clue') ? 'دليل جديد' : 'سرّ مكتشف';
    head.appendChild(kick);
    card.appendChild(head);
    var title = el('b','fx-reveal-title'); title.textContent = data.name || ''; card.appendChild(title);
    if(data.desc){ var p = el('p','fx-reveal-body'); p.textContent = data.desc; card.appendChild(p); }
    if(kind === 'clue' && data.count != null){
      var c2 = el('span','fx-reveal-count'); c2.textContent = data.count + '/5'; card.appendChild(c2);
    }
    var stamp = el('span','fx-reveal-stamp');
    stamp.setAttribute('aria-hidden','true');
    stamp.textContent = (kind === 'clue') ? 'وُجد' : 'سِرّ';
    card.appendChild(stamp);
    stage.appendChild(card);
    wrap.appendChild(stage);
    return wrap;
  }
  function reveal(kind, instr){
    if(!app || !instr) return false;
    hideReveal(true);
    var data;
    if(kind === 'clue'){
      data = {name: instr.n, desc: instr.d, count: instr.count};
    } else {
      var s = (typeof SECRETS !== 'undefined') ? SECRETS[instr.id] : null;
      data = {name: instr.n, desc: s ? s.d : ''};
    }
    var node = buildReveal(kind, data);
    node.addEventListener('pointerdown', function(e){ e.stopPropagation(); hideReveal(); }, {passive:true});
    app.appendChild(node);
    revealEl = node;
    revealTimer = setTimeout(function(){ hideReveal(); }, kind === 'clue' ? 3200 : 3800);
    return true;
  }

  /* ---------------- الخطّافات العامة (تُنادى من ui.js) ---------------- */
  function onSay(who){
    var sp = byId('sprites'); if(!sp) return;
    var rgb = '240,207,142';
    try{ rgb = hexRgb(themeAccent(who)); }catch(e){}
    sp.style.setProperty('--spk-rgb', rgb);
    sp.classList.remove('fx-narr');
  }
  function onNarr(){
    var sp = byId('sprites'); if(!sp) return;
    sp.style.removeProperty('--spk-rgb');
    sp.classList.add('fx-narr');
  }
  function onSceneStart(id){
    lastTension = 0;
    hideReveal(true);
    pageTurn();
    var sc = (typeof SCENES !== 'undefined') ? SCENES[id] : null;
    var t = (sc && sc.tension) ? sc.tension : 0;
    if(t >= 0.6 && !reduced()){
      setTimeout(function(){
        try{ if(!UI || !UI.runner || UI.runner.sceneId !== id) return; }catch(e){}
        emberPulse(true); microShake();
      }, 380);
    }
  }
  function onTension(level){
    var lv = Number(level) || 0;
    if(lv >= 0.9 && lastTension < 0.5){ emberPulse(); microShake(); }
    lastTension = lv;
  }
  function onFx(name){
    if(name === 'shake' || name === 'shake-hard' || name === 'flash-red') emberPulse();
  }
  function onEnding(){
    hideReveal(true);
    if(turnEl && turnEl.parentNode){ turnEl.parentNode.removeChild(turnEl); turnEl = null; }
  }

  /* ---------------- التهيئة ---------------- */
  function init(){
    app = byId('app'); if(!app) return;
    buildParticles();
    syncScreen();
    try{
      var mo = new MutationObserver(syncScreen);
      ['screen-menu','screen-game','screen-ending'].forEach(function(id){
        var n = byId(id); if(n) mo.observe(n, {attributes:true, attributeFilter:['class']});
      });
    }catch(e){}
    /* موجة اللمس على أزرار الاختيار (عرض فقط — لا تلمس منطق الاختيار) */
    document.addEventListener('pointerdown', function(e){
      var t = e.target;
      var btn = (t && t.closest) ? t.closest('.choice-btn') : null;
      if(!btn) return;
      var box = btn.closest('#choices');
      if(!box || box.dataset.locked === '1') return;
      var r = btn.getBoundingClientRect();
      var rip = el('i','fx-ripple'); rip.setAttribute('aria-hidden','true');
      rip.style.setProperty('--rx', Math.max(0, Math.min(r.width,  e.clientX - r.left)).toFixed(0)+'px');
      rip.style.setProperty('--ry', Math.max(0, Math.min(r.height, e.clientY - r.top )).toFixed(0)+'px');
      btn.appendChild(rip);
      setTimeout(function(){ if(rip.parentNode) rip.parentNode.removeChild(rip); }, 620);
    }, {passive:true});
  }

  window.Fx = {
    onSay: onSay,
    onNarr: onNarr,
    onSceneStart: onSceneStart,
    onTension: onTension,
    onFx: onFx,
    onEnding: onEnding,
    reveal: reveal,
    hideReveal: hideReveal
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
