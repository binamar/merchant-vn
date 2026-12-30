/* =========================================================
   التاجر — طبقة الواجهة: DOM، الأصول، الصوت، التأثيرات، النوافذ
   ========================================================= */
'use strict';

/* ---------------- أدوات عامة ---------------- */
const $ = (s, r)=> (r||document).querySelector(s);
const $$ = (s, r)=> Array.from((r||document).querySelectorAll(s));
const el = (tag, cls, html)=>{
  const e=document.createElement(tag);
  if(cls) e.className=cls;
  if(html!=null) e.innerHTML=html;
  return e;
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const waitMs=(ms)=>new Promise(r=>setTimeout(r,ms));
const hexRgb=(hex)=>{
  if(!hex) return '240,207,142';
  let h=String(hex).trim().replace('#','');
  if(h.length===3) h=h.split('').map(c=>c+c).join('');
  const n=parseInt(h,16);
  if(isNaN(n)) return '240,207,142';
  return ((n>>16)&255)+','+((n>>8)&255)+','+(n&255);
};
const GOLD_RGB='240,207,142';

/* ---------------- الثيمات: «دفتر دافئ» (افتراضي) + «ليل فحمي» + «ليل كحلي» ----------------
   الثيم يبدّل متغيّرات الألوان فقط؛ البنية والخطوط والزخارف ثابتة.
   لكل ثيم لوحة accent أعمق/أكثر تشبّعًا للشخصيات (بلا وردي باستيل). */
const THEMES={
  warm:{label:'دافئ', full:'دفتر دافئ', color:'#1c1218', gold:'240,207,142', accents:null},
  charcoal:{label:'فحمي', full:'ليل فحمي', color:'#0b0e10', gold:'201,164,90', accents:{
    malik:'#d9a441', rami:'#4f9fe0', lina:'#5fb877', sami:'#9b7be0', ghurab:'#d1604f',
    monster1:'#b0605c', monster2:'#b0605c', monster3:'#b0605c', king:'#e6b84a',
    idris:'#c9a86a', haroun:'#8fa6bd', nurse:'#a98fc9', guard:'#93a7b8', narrator:'#b0a38a'}},
  navy:{label:'كحلي', full:'ليل كحلي', color:'#080f1c', gold:'201,164,90', accents:{
    malik:'#e0b04a', rami:'#5aa8e8', lina:'#5cbf8a', sami:'#a487e6', ghurab:'#d2685a',
    monster1:'#b46868', monster2:'#b46868', monster3:'#b46868', king:'#f0c255',
    idris:'#cfb07a', haroun:'#93b0cc', nurse:'#b39ad4', guard:'#9ab4c8', narrator:'#b5a98f'}}
};
const THEME_ORDER=['warm','charcoal','navy'];
function currentTheme(){
  try{ const t=Store.meta&&Store.meta.settings&&Store.meta.settings.theme; return THEMES[t]?t:'warm'; }catch(e){ return 'warm'; }
}
function themeAccent(who){
  const th=THEMES[currentTheme()];
  const ch=(typeof CHARS!=='undefined')&&CHARS[who];
  const base=ch&&ch.color?ch.color:'#f0cf8e';
  return (th.accents&&th.accents[who])||base;
}
function applyAccent(who){
  const dlg=$('#dlg'); if(!dlg) return;
  if(who){ const ac=themeAccent(who); dlg.style.setProperty('--accent', ac); dlg.style.setProperty('--accent-rgb', hexRgb(ac)); }
  else { dlg.style.setProperty('--accent', 'var(--gold)'); dlg.style.setProperty('--accent-rgb', THEMES[currentTheme()].gold); }
}
function applyTheme(name){
  const t=THEMES[name]?name:'warm';
  document.documentElement.setAttribute('data-theme', t);
  const mc=document.querySelector('meta[name="theme-color"]'); if(mc) mc.setAttribute('content', THEMES[t].color);
  const dlg=$('#dlg');
  if(dlg){ if(dlg.classList.contains('narr')) applyAccent(null); else if(typeof UI!=='undefined' && UI.currentWho) applyAccent(UI.currentWho); }
}

/* ---------------- نغمات واجهة خفيفة (Web Audio — بلا ملفات إضافية) ---------------- */
const Cues={
  ctx:null,
  ensure(){
    if(this.ctx) return this.ctx;
    try{ const AC=window.AudioContext||window.webkitAudioContext; if(AC) this.ctx=new AC(); }catch(e){}
    return this.ctx;
  },
  play(kind){
    const s=(typeof Store!=='undefined'&&Store.meta&&Store.meta.settings)||DEFAULT_SETTINGS;
    if(!s || !s.sfx) return;
    const ctx=this.ensure(); if(!ctx) return;
    if(ctx.state==='suspended'){ try{ ctx.resume().catch(()=>{}); }catch(e){} }
    const vol=(s.sfxVol==null?0.8:s.sfxVol)*0.5;
    if(vol<=0.001) return;
    const t=ctx.currentTime;
    const note=(f,at,dur,type,g,to)=>{
      try{
        const o=ctx.createOscillator(), gn=ctx.createGain();
        o.type=type||'sine'; o.frequency.setValueAtTime(f,at);
        if(to) o.frequency.exponentialRampToValueAtTime(to, at+dur);
        gn.gain.setValueAtTime(0.0001,at);
        gn.gain.exponentialRampToValueAtTime(Math.max(0.0002,g*vol), at+0.012);
        gn.gain.exponentialRampToValueAtTime(0.0001, at+dur);
        o.connect(gn); gn.connect(ctx.destination);
        o.start(at); o.stop(at+dur+0.04);
      }catch(e){}
    };
    if(kind==='tap'){ note(720,t,0.07,'triangle',0.16,880); }
    else if(kind==='hover'){ note(1180,t,0.045,'sine',0.07); }
    else if(kind==='confirm'){ note(587.3,t,0.16,'triangle',0.2,880); note(880,t+0.085,0.22,'triangle',0.2,1174.7); note(1318.5,t+0.17,0.28,'sine',0.09); }
    else if(kind==='open'){ note(440,t,0.12,'triangle',0.13,660); note(660,t+0.06,0.16,'sine',0.09,880); }
    else if(kind==='close'){ note(660,t,0.12,'triangle',0.12,440); }
    else if(kind==='auto'){ note(990,t,0.09,'sine',0.1,1240); }
  }
};

/* ---------------- مخبأ الأصول (تحميل عند الحاجة فقط) ---------------- */
const Assets = {
  img:new Map(), max:60,
  get(p){ return this.img.get(p); },
  has(p){ return this.img.has(p); },
  load(p){
    if(this.img.has(p)) return Promise.resolve(this.img.get(p));
    return new Promise((res,rej)=>{
      const im=new Image();
      im.onload=()=>{ this.img.set(p,im); this.touch(p); res(im); };
      im.onerror=()=>{ this.img.set(p,null); res(null); };
      im.src=p;
      // مهلة أمان
      setTimeout(()=>{ if(!this.img.has(p)){ this.img.set(p,null); res(null); } }, 4000);
    });
  },
  touch(p){ if(this.img.has(p)){ const v=this.img.get(p); this.img.delete(p); this.img.set(p,v); } },
  evict(keep){
    for(const k of Array.from(this.img.keys())){
      if(keep && keep.has(k)) continue;
      if(this.img.size<=this.max) break;
      this.img.delete(k);
    }
  }
};
const IMG = {
  bg:(n)=>'backgrounds/'+n+'.jpg',
  char:(who,pose)=>CHARS[who].folder+'/'+who+'_'+pose+'.png'
};

/* ---------------- الصوت ---------------- */
const Sound = {
  music:null, tension:null, ambient:null, pool:[], pi:0,
  settings:null,
  init(){
    this.music=new Audio(); this.music.loop=true; this.music.preload='auto';
    this.tension=new Audio(); this.tension.loop=true; this.tension.preload='auto'; this.tension.volume=0;
    this.ambient=new Audio(); this.ambient.loop=true; this.ambient.preload='auto'; this.ambient.volume=0.35;
    for(let i=0;i<6;i++){ const a=new Audio(); a.preload='auto'; this.pool.push(a); }
  },
  applySettings(){
    const s=Store.meta.settings||DEFAULT_SETTINGS;
    this.music.volume = s.music? s.musicVol : 0;
    this.tension.volume = s.music? s.musicVol*(this._t||0) : 0;
    this.ambient.volume = s.sfx? 0.35*s.sfxVol : 0;
    this.pool.forEach(a=>a.volume = s.sfx? s.sfxVol : 0);
    if(typeof syncUIState==='function'){ try{ syncUIState(); }catch(e){} }
  },
  playMusic(name, tension){
    this._t = tension||0;
    if(!name){ this.stopMusic(); return; }
    const m='music/'+name+'.wav', t='music/'+name+'_tension.wav';
    if(this.music.dataset.cur!==m){
      this.music.dataset.cur=m;
      this.music.src=m; this.tension.src=t;
      this.music.play().catch(()=>{});
      this.tension.play().catch(()=>{});
    } else if(this.music.paused && !document.hidden){
      this.music.play().catch(()=>{}); this.tension.play().catch(()=>{});
    }
    this.applySettings();
  },
  setTension(v){ this._t=v; const s=Store.meta.settings||DEFAULT_SETTINGS;
    this.tension.volume = s.music? s.musicVol*v : 0; },
  stopMusic(){ try{this.music.pause(); this.tension.pause();}catch(e){} this.music.dataset.cur=''; this._t=0; },
  playAmbient(name){
    if(!name){ try{this.ambient.pause();}catch(e){} this.ambient.dataset.cur=''; return; }
    const p='sfx/'+name+'.wav';
    if(this.ambient.dataset.cur!==p){ this.ambient.dataset.cur=p; this.ambient.src=p; this.ambient.play().catch(()=>{}); }
    else if(this.ambient.paused && !document.hidden){ this.ambient.play().catch(()=>{}); }
    this.applySettings();
  },
  sfx(name){
    const s=Store.meta.settings||DEFAULT_SETTINGS;
    if(!s.sfx || !name) return;
    const a=this.pool[this.pi++ % this.pool.length];
    a.src='sfx/'+name+'.wav'; a.volume=s.sfxVol;
    a.play().catch(()=>{});
  },
  stopAll(){
    [this.music,this.tension,this.ambient].forEach(a=>{try{a.pause();}catch(e){}});
    this.pool.forEach(a=>{try{a.pause();}catch(e){}});
  },
  pauseAll(){ this.stopAll(); },
  resumeMusic(){
    const s=Store.meta.settings||DEFAULT_SETTINGS;
    if(!s.music) return;
    if(this.music.src) this.music.play().catch(()=>{});
    if(this.tension.src) this.tension.play().catch(()=>{});
  }
};

/* ---------------- الحالة العامة للواجهة ---------------- */
const UI = {
  runner:null,
  typing:false, typeTimer:null, fullText:'', shownText:'',
  currentWho:null, currentExpr:null,
  skipTimer:null, skipping:false,
  sceneInUse:new Set(),
  autoTimer:null
};

/* ---------------- تأثيرات ---------------- */
function runFx(name, opt){
  const s=Store.meta.settings||DEFAULT_SETTINGS;
  const speed = s.fxSpeed||1;
  const dur = (d)=> d/speed;
  if(window.Fx) Fx.onFx(name);
  const stage=$('#stage'), fx=$('#fx'), top=$('#fx-top');
  const addClass=(elm,cls,d)=>{
    elm.classList.remove(cls); void elm.offsetWidth;
    elm.classList.add(cls);
    setTimeout(()=>elm.classList.remove(cls), dur(d));
  };
  switch(name){
    case 'shake': addClass(stage,'shake',520); break;
    case 'shake-hard': addClass(stage,'shake-hard',720); break;
    case 'flash-red': case 'flash-white': case 'flash-black':{
      const d=el('div','flash-'+name.split('-')[1]); top.appendChild(d);
      setTimeout(()=>d.remove(), dur(1150)); break; }
    case 'focus':{
      const d=el('div','focus-lines'); top.appendChild(d);
      setTimeout(()=>d.remove(), dur(1500)); break; }
    case 'vignette':{
      const d=el('div','vignette'); top.appendChild(d);
      setTimeout(()=>d.remove(), dur(1700)); break; }
    case 'zoom': addClass($('#sprites'),'zoom-face',2400); break;
    case 'heartbeat': addClass(stage,'heartbeat',1100); break;
    case 'fade-in': stage.style.opacity=0; setTimeout(()=>{stage.style.transition='opacity .8s';stage.style.opacity=1;},20); break;
    case 'fade-out': stage.style.transition='opacity .8s'; stage.style.opacity=0;
      setTimeout(()=>{stage.style.opacity=1;}, dur(900)); break;
    case 'whiteout':{
      const d=el('div','flash-white'); d.style.animationDuration=dur(1400)+'ms';
      top.appendChild(d); setTimeout(()=>d.remove(), dur(1450)); break; }
    default: break;
  }
}

/* ---------------- تحميل أصول مشهد ---------------- */
function sceneAssets(sc){
  const set=new Set();
  if(sc.bg) set.add(IMG.bg(sc.bg));
  if(sc.music){ set.add('music/'+sc.music+'.wav'); set.add('music/'+sc.music+'_tension.wav'); }
  if(sc.ambient) set.add('sfx/'+sc.ambient+'.wav');
  for(const c of sc.script){
    if(c.t==='say'||c.t==='show'){
      const who=c.who; if(!CHARS[who]) continue;
      const pose=c.pose||(c.t==='say'?(UI.lastPose[who]||'stand'):'stand');
      const expr=c.expr||'neutral';
      set.add(IMG.char(who,pose));
      if(c.t==='say') set.add(IMG.char(who,expr));
    }
    if(c.t==='sfx') set.add('sfx/'+c.name+'.wav');
    if(c.t==='bg' && c.name) set.add(IMG.bg(c.name));
    if(c.t==='music' && c.name){ set.add('music/'+c.name+'.wav'); set.add('music/'+c.name+'_tension.wav'); }
    if(c.t==='ambient' && c.name) set.add('sfx/'+c.name+'.wav');
  }
  return set;
}
UI.lastPose={};

async function preloadScene(sc){
  const set=sceneAssets(sc);
  UI.sceneInUse=set;
  const jobs=[];
  for(const p of set){
    if(p.endsWith('.jpg')||p.endsWith('.png')) jobs.push(Assets.load(p));
    else { const a=new Audio(); a.src=p; a.load&&a.load(); }
  }
  try{ await Promise.race([Promise.all(jobs), waitMs(1400)]); }catch(e){}
  Assets.evict(set);
}

/* ---------------- عرض العناصر على المسرح ---------------- */
function spriteImg(who,pose){ return IMG.char(who, pose||UI.lastPose[who]||'stand'); }

function renderStage(stage){
  const bg=$('#bg');
  if(stage.bg){
    bg.style.backgroundImage='url("'+IMG.bg(stage.bg)+'")';
    bg.className='bg '+(stage.filter==='night'?'bg-filter-night':stage.filter==='dawn'?'bg-filter-dawn':'');
  }
  const wrap=$('#sprites'); wrap.innerHTML='';
  for(const who in stage.sprites){
    const sp=stage.sprites[who]; if(!sp.visible) continue;
    UI.lastPose[who]=sp.pose||UI.lastPose[who]||'stand';
    const d=el('div','sprite sprite-at-'+(sp.at||'center')+' sprite-size-'+(sp.size||2)+(sp.dim?' dim':''));
    d.dataset.who=who;
    const p=spriteImg(who,sp.pose);
    const fb=IMG.char(who, sp.expr||'neutral');
    if(Assets.has(p) && Assets.get(p)){ const im=document.createElement('img'); im.src=p; im.alt=''; d.appendChild(im); }
    else if(Assets.has(fb) && Assets.get(fb)){ const im=document.createElement('img'); im.src=fb; im.alt=''; im.className='sprite-fallback'; d.appendChild(im); }
    else { d.appendChild(el('div','silhouette')); }
    wrap.appendChild(d);
  }
}

function renderSay(instr){
  const who=instr.who;
  UI.currentWho=who; UI.currentExpr=instr.expr;
  const ch=CHARS[who];
  const nameEl=$('#dlg-name'), txt=$('#dlg-text'), port=$('#portrait'), pimg=$('#portrait-img');
  nameEl.textContent = ch? (NAMES[who]!==undefined?NAMES[who]:ch.name) : '';
  nameEl.style.color = '';
  const dlg=$('#dlg');
  dlg.classList.remove('narr');
  applyAccent(who);
  txt.classList.remove('narration');
  dlg.classList.remove('say-pop'); void dlg.offsetWidth; dlg.classList.add('say-pop');
  const expr=instr.expr||'neutral';
  const p=IMG.char(who,expr);
  const loaded = Assets.has(p)?Assets.get(p):null;
  if(loaded){ pimg.src=p; port.classList.remove('empty'); }
  else { port.classList.add('empty'); }
  // تمييز المتحدث
  $$('.sprite').forEach(d=>d.classList.toggle('speaking', d.dataset.who===who));
  $$('.sprite').forEach(d=>d.classList.toggle('dim', who && d.dataset.who!==who));
  if(window.Fx) Fx.onSay(who);
  typeText(instr.text);
}
function renderNarr(instr){
  const dlg=$('#dlg');
  $('#dlg-name').textContent='';
  applyAccent(null);
  dlg.classList.add('narr');
  $('#dlg-text').classList.add('narration');
  dlg.classList.remove('say-pop'); void dlg.offsetWidth; dlg.classList.add('say-pop');
  $('#portrait').classList.add('empty');
  $$('.sprite').forEach(d=>d.classList.remove('speaking'));
  if(window.Fx) Fx.onNarr();
  typeText(instr.text);
}

/* ---------------- كتابة النص ---------------- */
function typeText(text){
  text = (text==null)?'':String(text);
  const s=Store.meta.settings||DEFAULT_SETTINGS;
  clearInterval(UI.typeTimer);
  UI.fullText=text; UI.shownText=''; UI.typing=true;
  const box=$('#dlg-text'); box.innerHTML='';
  const caret=el('span','caret'); box.appendChild(caret);
  $('#next-mark').classList.remove('on');
  if(!s.visualText){ box.style.visibility='hidden'; } else box.style.visibility='visible';
  const base = clamp(34/s.textSpeed, 6, 90);
  let i=0;
  UI.typeTimer=setInterval(()=>{
    i++;
    UI.shownText=text.slice(0,i);
    box.textContent=UI.shownText;
    box.appendChild(caret);
    if(i>=text.length){ finishType(); }
  }, base);
  UI.typeTotal=text.length;
}
function finishType(){
  clearInterval(UI.typeTimer); UI.typing=false;
  const box=$('#dlg-text');
  box.textContent=UI.fullText;
  $('#next-mark').classList.add('on');
}
function skipType(){ if(UI.typing){ finishType(); return true; } return false; }

/* ---------------- الخيارات ---------------- */
function renderChoice(instr){
  const box=$('#choices'); box.innerHTML=''; box.dataset.locked=''; box.classList.remove('hidden');
  const rule=el('div','choices-rule'); rule.innerHTML='<i></i><b></b><i></i>'; box.appendChild(rule);
  instr.options.forEach((o,i)=>{
    const b=el('button','choice-btn'+(o.hidden?' hidden-choice':''));
    b.style.setProperty('--i', i);
    b.innerHTML='<i class="choice-pip" aria-hidden="true"></i><span class="choice-text">'+o.text
      +(o.tag?'<span class="clue-tag">'+o.tag+'</span>':'')+'</span><i class="choice-pip" aria-hidden="true"></i>';
    b.addEventListener('pointerenter',(e)=>{ if(e.pointerType==='mouse' && !box.dataset.locked) Cues.play('hover'); });
    b.addEventListener('pointerdown',()=>{ if(!box.dataset.locked){ Cues.play('tap'); b.classList.add('pressed'); } });
    b.addEventListener('pointerup',()=>b.classList.remove('pressed'));
    b.addEventListener('pointercancel',()=>b.classList.remove('pressed'));
    b.onclick=(e)=>{ e.stopPropagation();
      if(box.dataset.locked) return;
      box.dataset.locked='1'; Cues.play('confirm'); b.classList.add('choosing');
      setTimeout(()=>{ if(box.dataset.locked!=='1') return; box.dataset.locked=''; box.classList.add('hidden'); UI.runner.choose(i); }, 240);
    };
    box.appendChild(b);
  });
}

/* ---------------- استقبال أوامر المحرك ---------------- */
function onInstr(instr){
  const r=UI.runner;
  switch(instr.k){
    case 'sceneStart': {
      const d=$('#dlg'); applyAccent(null);
      d.classList.remove('enter'); void d.offsetWidth; d.classList.add('enter');
      const stEl=$('#scene-title'); stEl.textContent=instr.title||'';
      stEl.classList.remove('flash'); void stEl.offsetWidth; stEl.classList.add('flash');
      renderStage({bg:instr.bg,filter:instr.filter,sprites:{}});
      if(window.Fx) Fx.onSceneStart(instr.id);
      Sound.playMusic(instr.music, 0);
      if(instr.ambient) Sound.playAmbient(instr.ambient);
      break; }
    case 'rebuildStage':
      renderStage(instr.stage);
      Sound.playMusic(instr.stage.music, instr.stage.tension||0);
      if(instr.stage.ambient) Sound.playAmbient(instr.stage.ambient);
      break;
    case 'bg': {
      const bg=$('#bg');
      bg.classList.add('fading');
      setTimeout(()=>{
        bg.style.backgroundImage='url("'+IMG.bg(instr.name)+'")';
        bg.className='bg '+(instr.filter==='night'?'bg-filter-night':instr.filter==='dawn'?'bg-filter-dawn':'');
        bg.classList.remove('fading');
      }, 260);
      break; }
    case 'clear': $('#sprites').innerHTML=''; break;
    case 'show': {
      UI.lastPose[instr.who]=instr.pose||UI.lastPose[instr.who]||'stand';
      const st=UI.runner.stage.sprites[instr.who];
      if(st){ st.visible=true; st.pose=instr.pose||st.pose; st.at=instr.at||st.at;
              st.size=instr.size||st.size; st.expr=instr.expr||st.expr; st.dim=!!instr.dim; }
      renderStage(UI.runner.stage);
      break; }
    case 'hide': {
      const st=UI.runner.stage.sprites[instr.who]; if(st) st.visible=false;
      const d=$('.sprite[data-who="'+instr.who+'"]'); if(d) d.remove();
      break; }
    case 'music': Sound.playMusic(instr.name, instr.tension||0); if(window.Fx) Fx.onTension(instr.tension||0); break;
    case 'musicStop': Sound.stopMusic(); break;
    case 'tension': Sound.setTension(instr.level||0); break;
    case 'ambient': Sound.playAmbient(instr.name); break;
    case 'ambientStop': Sound.playAmbient(null); break;
    case 'sfx': Sound.sfx(instr.name); break;
    case 'fx': runFx(instr.name, instr.opt); break;
    case 'wait': {
      const s=Store.meta.settings||DEFAULT_SETTINGS;
      const ms=(instr.ms||800)/ (s.fxSpeed||1);
      setTimeout(()=>{ UI.runner.resumeWait(); }, ms);
      break; }
    case 'say': renderSay(instr); break;
    case 'narr': renderNarr(instr); break;
    case 'choice': renderChoice(instr); break;
    case 'clue': if(window.Fx) Fx.reveal('clue', instr); else showToast('دليل جديد — '+instr.n, instr.d+' ('+instr.count+'/5)'); Sound.sfx('clue'); break;
    case 'secret': if(window.Fx) Fx.reveal('secret', instr); else showToast('سرّ مكتشف', instr.n); Sound.sfx('secret'); break;
    case 'endingUnlocked': Store.meta.endings[instr.n]=true; Store.saveMeta(); break;
    case 'title': $('#scene-title').textContent=instr.text; break;
    case 'sceneEnd': onSceneEnd(); break;
    case 'ending': onEnding(instr.n); break;
    case 'error': console.warn('VN:', instr.msg); break;
  }
}

/* ---------------- التنبيه ---------------- */
let toastTimer=null;
function showToast(title, body){
  const t=$('#toast');
  t.innerHTML='<b>'+title+'</b><span>'+body+'</span>';
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.add('hidden'), 3600);
}

/* ---------------- تقدّم المشهد ---------------- */
function onSceneEnd(){
  stopSkip();
  const sc=SCENES[UI.runner.sceneId];
  if(sc && sc.next){
    const nxt=SCENES[sc.next];
    if(nxt){ preloadScene(nxt); UI.runner.startScene(sc.next, true); return; }
  }
  // لا يوجد مشهد تالٍ: نعود للقائمة
  Sound.stopMusic(); Sound.playAmbient(null);
  showMenu();
}

/* ---------------- النهايات ---------------- */
function onEnding(n){
  stopSkip();
  Store.meta.endings[n]=true;
  Store.meta.plays=(Store.meta.plays||0)+1;
  const clues=UI.runner.s.clues;
  Store.meta.gallery=Store.meta.gallery||{};
  clues.forEach(c=>Store.meta.gallery[c]=true);
  Store.saveMeta();
  const e=ENDINGS[n]||{title:'نهاية', text:''};
  $('#ending-title').textContent=e.title;
  $('#ending-text').textContent=e.text;
  $('#ending-bg').style.backgroundImage='url("'+IMG.bg(e.bg||'ending')+'")';
  const st=$('#ending-stats');
  st.innerHTML='<span>الأدلة: <b>'+clues.length+'/5</b></span>'
             + '<span>الأسرار: <b>'+Object.keys(Store.meta.secrets).length+'/3</b></span>';
  show('#screen-ending'); hide('#screen-game');
  if(window.Fx) Fx.onEnding();
  Sound.stopMusic();
  Sound.playMusic('ending', 0);
}

/* ---------------- الشاشات ---------------- */
function show(sel){ $(sel).classList.remove('hidden'); }
function hide(sel){ $(sel).classList.add('hidden'); }
function showMenu(){
  stopSkip();
  hide('#screen-game'); hide('#screen-ending'); show('#screen-menu');
  Sound.stopMusic();
  Sound.playMusic('menu', 0);
  refreshMenu();
}
function refreshMenu(){
  const meta=Store.meta;
  const s=Object.keys(meta.secrets||{}).length;
  $('#menu-progress').textContent='الأسرار: '+s+'/3';
  $('#btn-continue').disabled = !Store.load('auto');
  document.body.classList.toggle('secret-unlocked', !!meta.secrets.sun);
}
function startGame(fresh){
  stopSkip(); hide('#choices'); document.body.classList.remove('ui-hidden');
  if(fresh){ UI.runner.s=freshState(); }
  hide('#screen-menu'); hide('#screen-ending'); show('#screen-game');
  Sound.stopMusic();
  const first = SCENES.scene00;
  preloadScene(first).then(()=>{ UI.runner.startScene('scene00', true); });
}

/* ---------------- الحفظ والتحميل ---------------- */
function doAutosave(){
  if(!UI.runner || !UI.runner.sceneId) return;
  if($('#screen-game').classList.contains('hidden')) return;
  if(!Store.load || !UI.runner.s) return;
  const data=Store.saveData(UI.runner,'auto',UI.runner.s.sceneTitle);
  Store.save('auto', data);
}
function loadFromData(data){
  if(!data) return false;
  stopSkip(); closeOverlay();
  clearInterval(UI.typeTimer); UI.typing=false;
  UI.runner.s=data.s||freshState();
  UI.runner.stage=data.stage||UI.runner.freshStage();
  UI.runner.sceneId=data.sceneId;
  UI.runner.scene=SCENES[data.sceneId];
  UI.runner.pc=data.pc||0;
  UI.runner.waiting=null;
  hide('#screen-menu'); hide('#screen-ending'); show('#screen-game');
  preloadScene(UI.runner.scene).then(()=>{
    onInstr({k:'rebuildStage', stage:UI.runner.stage});
    UI.runner.pump();
  });
  return true;
}

/* ---------------- التخطي والرجوع ---------------- */
function startSkip(){
  if(UI.skipping) return;
  UI.skipping=true; $('#btn-skip').classList.add('active'); syncUIState();
  const step=()=>{
    if(!UI.skipping) return;
    if(UI.typing){ finishType(); }
    else if(UI.runner.waiting==='advance'||UI.runner.waiting==='wait'){
      UI.runner.advance();
    }
    if(UI.runner.waiting==='choice'||UI.runner.waiting==='ending'||UI.runner.waiting==='done'){ stopSkip(); return; }
    UI.skipTimer=setTimeout(step, 120);
  };
  step();
}
function stopSkip(){
  UI.skipping=false; clearTimeout(UI.skipTimer);
  $('#btn-skip').classList.remove('active'); syncUIState();
}

/* ---------------- النوافذ المنبثقة ---------------- */
function openOverlay(title, node){
  const box=$('#overlay-content');
  box.innerHTML='';
  if(title) box.appendChild(el('h3','ov-title',title));
  box.appendChild(node);
  show('#overlay'); $('#overlay-box').scrollTop=0;
  Cues.play('open');
}
function closeOverlay(){ if($('#overlay').classList.contains('hidden')) return; hide('#overlay'); $('#overlay-content').innerHTML=''; Cues.play('close'); }

function openLog(){
  const box=el('div','log-box');
  const log=UI.runner.s.log;
  if(!log.length) box.appendChild(el('div','log-line narr','لا يوجد حوار بعد.'));
  log.slice(-80).forEach(l=>{
    box.appendChild(el('div','log-line'+(l.w?'':' narr'), (l.w?'<b>'+(NAMES[l.w]||l.w)+':</b> ':'')+l.x));
  });
  openOverlay('سجل الحوار', box);
}
function openClues(){
  const box=el('div','clue-list');
  Object.keys(CLUES).forEach(id=>{
    const has=UI.runner.s.clues.indexOf(id)>=0;
    box.appendChild(el('div','clue-item'+(has?'':' missing'),
      '<span class="ci-ic">'+(has?'◆':'◇')+'</span><div><b>'+CLUES[id].n+'</b><span>'+(has?CLUES[id].d:'لم يُكتشف بعد.')+'</span></div>'));
  });
  openOverlay('الأدلة ('+UI.runner.s.clues.length+'/5)', box);
}
function openGallery(){
  const meta=Store.meta;
  const g=el('div');
  g.appendChild(el('h4','ov-title','النهايات'));
  const grid=el('div','gal-grid');
  Object.keys(ENDINGS).forEach(n=>{
    const un=!!meta.endings[n];
    const c=el('div','gal-card'+(un?'':' locked'));
    c.appendChild(el('div','thumb'));
    c.querySelector('.thumb').style.backgroundImage='url("'+IMG.bg(ENDINGS[n].bg)+'")';
    c.appendChild(el('h4',null, un?ENDINGS[n].title:'؟؟؟'));
    c.appendChild(el('p',null, un?ENDINGS[n].text.slice(0,70)+'…':'لم تُكتشف بعد'));
    grid.appendChild(c);
  });
  g.appendChild(grid);
  g.appendChild(el('h4','ov-title','الأسرار'));
  const sg=el('div','secrets-list');
  Object.keys(SECRETS).forEach(id=>{
    const on=!!(meta.secrets[id]||UI.runner.s.secrets[id]);
    sg.appendChild(el('div','secret-item','<span>'+SECRETS[id].d+'</span><span class="st '+(on?'on':'')+'">'+(on?'مكتشف':'مغلق')+'</span>'));
  });
  g.appendChild(sg);
  g.appendChild(el('h4','ov-title','المشهد السري'));
  const bonus=el('div','secrets-list');
  const canBonus=!!(meta.secrets.logo||UI.runner.s.secrets.logo);
  const b=el('button','btn', canBonus?'مشاهدة المشهد السري':'مقفل — اكتشف سرّ الشعار أولًا');
  b.disabled=!canBonus;
  b.onclick=()=>{ closeOverlay(); hide('#screen-menu'); show('#screen-game');
    preloadScene(SCENES.scene_secret).then(()=>UI.runner.startScene('scene_secret',true)); };
  bonus.appendChild(b);
  g.appendChild(bonus);
  openOverlay('المعرض', g);
}
function openCredits(){
  const d=el('div','credits');
  d.innerHTML='<b>التاجر</b> — رواية بصرية بفصل واحد<br>'
    +'مبنية على سكريبت «لعبة التاجر» المرفق.<br>'
    +'الحرفة: <b>HTML / CSS / JavaScript</b> — تعمل دون اتصال.<br>'
    +'الصور: مولّدة بالذكاء الاصطناعي ثم قُصّت بخلفية شفافة.<br>'
    +'الصوت: مولّد برمجيًا (بدون حقوق خارجية).<br>'
    +'الفصل الأول: المدخل ← النهايات الأربع.';
  openOverlay('عن العمل', d);
}

/* ---------------- الإعدادات ---------------- */
function openSettings(){
  const s=Object.assign({}, DEFAULT_SETTINGS, Store.meta.settings||{});
  const box=el('div');
  const row=(label, control)=> box.appendChild(el('div','ov-row','<label>'+label+'</label>'));
  // نبني الصفوف يدويًا للتحكم الكامل
  box.innerHTML='';
  const addRow=(lbl, node)=>{ const r=el('div','ov-row'); r.appendChild(el('label',null,lbl)); r.appendChild(node); box.appendChild(r); };
  const toggle=(key)=>{
    const b=el('button','tbtn', s[key]?'مُفعّل':'مُعطّل');
    b.onclick=()=>{ s[key]=!s[key]; b.textContent=s[key]?'مُفعّل':'مُعطّل'; apply(); };
    return b;
  };
  const slider=(key,min,max,step,fmt)=>{
    const i=document.createElement('input'); i.type='range'; i.min=min; i.max=max; i.step=step; i.value=s[key];
    const v=el('span','val',fmt(s[key]));
    i.oninput=()=>{ s[key]=parseFloat(i.value); v.textContent=fmt(s[key]); apply(); };
    const w=el('div','ov-inline'); w.appendChild(i); w.appendChild(v);
    return w;
  };
  addRow('الموسيقى', toggle('music'));
  addRow('مستوى الموسيقى', slider('musicVol',0,1,0.05,v=>Math.round(v*100)+'%'));
  addRow('المؤثرات الصوتية', toggle('sfx'));
  addRow('مستوى المؤثرات', slider('sfxVol',0,1,0.05,v=>Math.round(v*100)+'%'));
  addRow('سرعة النص', slider('textSpeed',0.4,3,0.1,v=>v.toFixed(1)+'×'));
  addRow('سرعة التأثيرات', slider('fxSpeed',0.4,3,0.1,v=>v.toFixed(1)+'×'));
  addRow('حركة الشخصيات', toggle('motion'));
  addRow('إظهار النص', toggle('visualText'));
  addRow('حجم الخط', slider('fontSize',0.8,1.4,0.05,v=>Math.round(v*100)+'%'));
  const moon=el('div','ov-row');
  moon.appendChild(el('label',null,'☾ قمر الإعدادات'));
  const mb=el('button','tbtn','اضغطني');
  mb.id='set-moon';
  moon.appendChild(mb);
  box.appendChild(moon);
  // المظهر: ثلاثة أزرار قصيرة داخل صف واحد
  const themeSeg=el('div','ov-inline theme-seg');
  themeSeg.setAttribute('role','group'); themeSeg.setAttribute('aria-label','مظهر الواجهة');
  const themeBtns={};
  THEME_ORDER.forEach(key=>{
    const th=THEMES[key];
    const b=el('button','tbtn', th.label);
    b.type='button'; b.dataset.theme=key; b.title=th.full; b.setAttribute('aria-label', th.full);
    b.setAttribute('aria-pressed', s.theme===key?'true':'false');
    if(s.theme===key) b.classList.add('active');
    b.onclick=()=>{
      if(s.theme===key) return;
      s.theme=key; apply(); Cues.play('tap');
      THEME_ORDER.forEach(k=>{ const x=themeBtns[k];
        x.classList.toggle('active', k===key);
        x.setAttribute('aria-pressed', k===key?'true':'false');
      });
    };
    themeBtns[key]=b; themeSeg.appendChild(b);
  });
  addRow('المظهر', themeSeg);
  const apply=()=>{
    Store.meta.settings=s; Store.saveMeta();
    Sound.applySettings();
    applyTheme(s.theme);
    document.body.classList.toggle('no-motion', !s.motion);
    $('#dlg-text').style.fontSize=(1.125*s.fontSize)+'rem';
    syncUIState();
  };
  apply();
  openOverlay('الإعدادات', box);
  let taps=0;
  $('#set-moon').onclick=()=>{
    taps++;
    if(taps>=5){
      taps=0;
      UI.runner.unlockSecret('letter');
      Store.meta.secrets.letter=true; Store.saveMeta();
      const l=el('div','letter');
      l.innerHTML='<b>رسالة من مالك:</b><br>'
        +'من يقرأ الإعدادات إلى النهاية لم يعد عابرًا عاديًا… أنت مثلي: تفتّش في الزوايا التي لا ينظر إليها أحد، وتقرأ ما بين السطور، وتسأل عن الأشياء التي لا تُشترى. '
        +'الخمس أدلة لا تُباع، لكنها تفتح بابًا لا يُفتح إلا لمن جمعها كلها. أتممتَ العشر ضغطات؟ جرّب الشعار، ولا تخبر أحدًا أنك قرأت.'
        +'<br><br>— مالك';
      openOverlay('رسالة', l);
    }
  };
}

/* ---------------- نافذة الحفظ ---------------- */
function openSave(loadMode){
  const box=el('div');
  const slots=Store.slots();
  // خانة الحفظ التلقائي
  const auto=Store.load('auto');
  const a=el('div','slot');
  a.innerHTML='<div><span class="s-name">حفظ تلقائي</span>'
    +'<span class="s-info">'+(auto? (auto.s&&auto.s.sceneTitle?auto.s.sceneTitle:'مشهد '+(auto.sceneId||'')) +' • '+new Date(auto.at).toLocaleString('ar') : 'فارغ')+'</span></div>';
  const ab=el('button','tbtn','تحميل');
  ab.disabled=!auto; ab.onclick=()=>{ if(loadFromData(auto)) closeOverlay(); };
  a.appendChild(ab); box.appendChild(a);
  slots.forEach(sl=>{
    const d=el('div','slot');
    const info = sl.title? el('div',null,'<span class="s-name">خانة '+sl.slot+'</span><span class="s-info">'
        +sl.title+' • الأدلة '+sl.clues+'/5 • '+new Date(sl.at).toLocaleString('ar')+'</span>')
      : el('div',null,'<span class="s-name">خانة '+sl.slot+'</span><span class="s-empty">فارغة</span>');
    d.appendChild(info);
    const wrap=el('div'); wrap.style.display='flex'; wrap.style.gap='.4rem';
    const sv=el('button','tbtn','حفظ');
    sv.onclick=(e)=>{ e.stopPropagation();
      const data=Store.saveData(UI.runner, sl.slot, UI.runner.s.sceneTitle);
      Store.save(sl.slot, data); Store.saveMeta(); openSave(loadMode); };
    const ld=el('button','tbtn','تحميل'); ld.disabled=!sl.title;
    ld.onclick=(e)=>{ e.stopPropagation(); const dd=Store.load(sl.slot); if(loadFromData(dd)) closeOverlay(); };
    wrap.appendChild(sv); wrap.appendChild(ld); d.appendChild(wrap);
    box.appendChild(d);
  });
  openOverlay(loadMode?'تحميل':'حفظ', box);
}

/* ---------------- الأسرار: الشعار والشمس ---------------- */
function setupSecrets(){
  let taps=0, last=0;
  $('#logo').addEventListener('pointerdown',()=>{
    const now=Date.now();
    if(now-last>1400) taps=0;
    last=now; taps++;
    $('#logo').classList.remove('pulse'); void $('#logo').offsetWidth;
    $('#logo').classList.add('pulse');
    if(taps>=10){
      taps=0;
      UI.runner.unlockSecret('logo');
      Store.meta.secrets.logo=true; Store.saveMeta();
      showToast('سرّ الشعار','عشر ضغطات… فتح مشهد سرّي في المعرض.');
      Sound.sfx('secret');
    }
  });
  $('#menu-sun').addEventListener('pointerdown',()=>{
    if(Store.meta.secrets.sun) return;
    Store.meta.secrets.sun=true; Store.saveMeta();
    UI.runner.unlockSecret('sun');
    document.body.classList.add('secret-unlocked');
    showToast('سرّ الشمس','الشمس تراقب من فتح اللعبة في نهارها.');
    Sound.sfx('secret');
    refreshMenu();
  });
}

/* ---------------- الإيقاف عند إخفاء الشاشة ---------------- */
function setupPause(){
  const handler=()=>{
    const hidden=document.hidden||document.webkitHidden;
    document.body.classList.toggle('paused', hidden);
    if(hidden){ doAutosave(); Sound.pauseAll(); }
    else{
      const s=Store.meta.settings||DEFAULT_SETTINGS;
      if(s.music && !$('#screen-menu').classList.contains('hidden')) Sound.playMusic('menu',0);
      else if(s.music && UI.runner && UI.runner.stage.music) Sound.playMusic(UI.runner.stage.music, UI.runner.stage.tension||0);
    }
  };
  document.addEventListener('visibilitychange',handler);
  window.addEventListener('pagehide',()=>{ doAutosave(); Sound.pauseAll(); });
  window.addEventListener('pageshow',handler);
  window.addEventListener('blur',()=>{ document.body.classList.add('paused'); Sound.pauseAll(); });
  window.addEventListener('focus',handler);
  if(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App){
    Capacitor.Plugins.App.addListener('appStateChange',({isActive})=>{
      document.body.classList.toggle('paused', !isActive);
      if(!isActive) Sound.pauseAll(); else handler();
    });
  }
}

/* ---------------- الحالة الظاهرة للأزرار (كتم/تلقائي) ---------------- */
function syncUIState(){
  const s=(typeof Store!=='undefined'&&Store.meta&&Store.meta.settings)||DEFAULT_SETTINGS;
  const auto=$('#btn-auto'); if(auto) auto.setAttribute('aria-pressed', s.auto?'true':'false');
  const skip=$('#btn-skip'); if(skip) skip.setAttribute('aria-pressed', UI.skipping?'true':'false');
  const muted=!s.sfx;
  ['#btn-sound','#btn-sound-menu'].forEach(sel=>{
    const b=$(sel); if(!b) return;
    b.classList.toggle('is-muted', muted);
    b.setAttribute('aria-pressed', muted?'true':'false');
  });
}

/* ---------------- الوضع التلقائي ---------------- */
function setupAuto(){
  setInterval(()=>{
    const s=Store.meta.settings; if(!s || !s.auto) return;
    if(UI.typing || UI.skipping) return;
    if($('#screen-game').classList.contains('hidden')) return;
    if(!$('#overlay').classList.contains('hidden')) return;
    if(document.body.classList.contains('ui-hidden')) return;
    if(UI.runner && UI.runner.waiting==='advance'){ UI.runner.advance(); Cues.play('tap'); }
  }, 2600);
}

/* ---------------- ربط الأزرار ---------------- */
function bind(){
  $('#btn-new').onclick=()=>{ Sound.sfx('click'); startGame(true); };
  $('#btn-continue').onclick=()=>{ Sound.sfx('click');
    const a=Store.load('auto'); if(a) loadFromData(a); else showToast('لا يوجد حفظ','ابدأ لعبة جديدة أولًا.'); };
  $('#btn-gallery').onclick=()=>{ Sound.sfx('click'); openGallery(); };
  $('#btn-settings').onclick=()=>{ Sound.sfx('click'); openSettings(); };
  $('#btn-credits').onclick=()=>{ Sound.sfx('click'); openCredits(); };
  $('#btn-menu').onclick=()=>{ Sound.sfx('click'); stopSkip(); doAutosave(); showMenu(); };
  $('#btn-log').onclick=()=>{ Sound.sfx('click'); openLog(); };
  $('#btn-save').onclick=()=>{ Sound.sfx('click'); openSave(false); };
  $('#btn-skip').onclick=()=>{ Sound.sfx('click'); if(UI.skipping) stopSkip(); else startSkip(); };
  $('#btn-load').onclick=()=>{ Sound.sfx('click'); openSave(true); };
  $('#btn-settings-game').onclick=()=>{ Sound.sfx('click'); openSettings(); };
  $('#btn-hide').onclick=(e)=>{ e.stopPropagation(); document.body.classList.add('ui-hidden'); Cues.play('tap'); };
  $('#btn-auto').onclick=()=>{
    const st=Store.meta.settings; st.auto=!st.auto; Store.saveMeta(); Cues.play(st.auto?'auto':'tap');
    if(st.auto) stopSkip();
    syncUIState();
  };
  const toggleMute=(e)=>{ if(e) e.stopPropagation(); const st=Store.meta.settings;
    st.sfx=!st.sfx; Store.saveMeta(); Sound.applySettings(); if(st.sfx) Cues.play('tap'); };
  $('#btn-sound').onclick=toggleMute;
  $('#btn-sound-menu').onclick=toggleMute;
  $('#overlay-close').onclick=closeOverlay;
  $('#overlay').addEventListener('pointerdown',(e)=>{ if(e.target.id==='overlay') closeOverlay(); });
  $('#btn-ending-menu').onclick=()=>{ Sound.sfx('click'); showMenu(); };
  $('#btn-ending-replay').onclick=()=>{ Sound.sfx('click'); startGame(true); };

  // النقر على المسرح للتقدم
  $('#screen-game').addEventListener('pointerdown',(e)=>{
    if(!$('#overlay').classList.contains('hidden')) return;
    if(e.target.closest('#topbar')) return;
    if(e.target.closest('button')||e.target.closest('.choice-btn')) return;
    if(e.target.closest('#choices')) return;
    if(document.body.classList.contains('ui-hidden')){ document.body.classList.remove('ui-hidden'); return; }
    if(UI.skipping){ stopSkip(); return; }
    if(UI.typing){ skipType(); return; }
    if(UI.runner.waiting==='advance'){ Sound.sfx('blip'); UI.runner.advance(); }
  });
  // منع النقر على الشريط العلوي من المرور إلى المسرح
  $('#topbar').addEventListener('pointerdown',(e)=>{ e.stopPropagation(); });

}

/* ---------------- تشغيل ---------------- */
function boot(){
  Store.loadMeta();
  Store.meta.settings=Object.assign({}, DEFAULT_SETTINGS, Store.meta.settings||{});
  Store.saveMeta();
  Sound.init();
  Sound.applySettings();
  UI.runner=new Runner(onInstr);
  bind();
  setupSecrets();
  setupPause();
  applyTheme(Store.meta.settings.theme);
  document.body.classList.toggle('no-motion', !Store.meta.settings.motion);
  $('#dlg-text').style.fontSize=(1.125*Store.meta.settings.fontSize)+'rem';
  syncUIState();
  setupAuto();
  $('#menu-bg').style.backgroundImage='url("'+IMG.bg('menu')+'")';
  showMenu();
  // أول تفاعل: تفعيل الصوت
  const kick=()=>{ const s=Store.meta.settings; Cues.ensure(); if(s.music) Sound.playMusic('menu',0);
    document.removeEventListener('pointerdown',kick); };
  document.addEventListener('pointerdown',kick);
  // حفظ تلقائي دوري
  setInterval(()=>{ if(!$('#screen-game').classList.contains('hidden')) doAutosave(); }, 8000);
  // حساب زمن اللعب
  setInterval(()=>{ if(UI.runner && !$('#screen-game').classList.contains('hidden')) UI.runner.s.playTime++; }, 1000);
}
document.addEventListener('DOMContentLoaded',boot);
