/* Deterministic reversible scroll scene. Never captures wheel/touch input. */
(() => {
  'use strict';
  const hero = document.getElementById('safety-hero');
  if (!hero) return;
  const viewport = hero.querySelector('.safety-viewport');
  const character = hero.querySelector('.safety-character');
  const gearNodes = [...hero.querySelectorAll('.safety-gear')];
  const steps = [...hero.querySelectorAll('.safety-steps li')];
  const status = hero.querySelector('.safety-status-text');
  const counter = hero.querySelector('.safety-count');
  const sceneNote = hero.querySelector('.safety-stage-note');
  const scrollLabel = hero.querySelector('.safety-scroll-text');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
  const clamp = (n, a=0, b=1) => Math.max(a, Math.min(b, n));
  const ease = t => t*t*(3-2*t);
  // Coordinates are normalized to the character canvas, so sprite registration
  // remains the same for desktop, touch devices and orientation changes.
  const pieces = {
    helmet:       {crop:[390, 30, 232, 173], at:[-330, 210], rotate:-19, scale:1.17, step:0},
    glasses:      {crop:[411, 201, 193, 72], at:[350, 80], rotate:17, scale:1.40, step:1},
    vest:         {crop:[304, 320, 416, 598], at:[340, 90], rotate:12, scale:.70, step:2},
    'glove-left': {crop:[197, 878, 133, 216], at:[-190, 110], rotate:-20, scale:1.06, step:3},
    'glove-right':{crop:[698, 878, 128, 217], at:[-510, 120], rotate:9, scale:1.06, step:3},
    'boot-left':  {crop:[264, 1320, 178, 171], at:[440, -140], rotate:-10, scale:.91, step:4},
    'boot-right': {crop:[606, 1320, 179, 176], at:[245, -150], rotate:16, scale:.91, step:4}
  };
  const starts = [.07, .225, .38, .535, .69];
  const ends = [.205, .36, .515, .67, .84];
  const messages = [
    'İşe başlamadan önce, doğru ekipman.',
    '01 / Baret yerini alıyor.',
    '02 / Gözler korunuyor.',
    '03 / Görünürlük artıyor.',
    '04 / Eller korunuyor.',
    '05 / Sağlam adımlarla işe hazır.'
  ];
  const notes = ['Güvenlik, ilk adımla başlar.', 'Baş koruması', 'Göz koruması', 'Yüksek görünürlük', 'El koruması', 'Ayak koruması'];
  let width = 0, range = 1, top = 0, target = 0, current = 0, raf = 0;
  let lastPhase = -1, lastCount = -1, inView = true;
  for (const node of gearNodes) {
    const p = pieces[node.dataset.piece];
    const [x,y,w,h] = p.crop;
    const img = node.querySelector('img');
    // Crop the shared transparent atlas with CSS; no repeated downloads.
    img.style.width = `${1024/w*100}%`;
    img.style.height = `${1536/h*100}%`;
    img.style.left = `${-x/w*100}%`;
    img.style.top = `${-y/h*100}%`;
    node._piece = p;
    node._label = node.querySelector('.gear-label');
  }
  function render(progress) {
    let completed = 0, phase = 0;
    const factor = width / 1024;
    for (let i=0; i<steps.length; i++) {
      const t = clamp((progress-starts[i])/(ends[i]-starts[i]));
      steps[i].style.setProperty('--step-progress', t.toFixed(4));
      steps[i].classList.toggle('is-active', t>0 && t<1);
      steps[i].classList.toggle('is-done', t>=1);
      if (t>=1) completed++;
      if (t>0) phase=i+1;
    }
    for (const node of gearNodes) {
      const p = node._piece;
      const linear = clamp((progress-starts[p.step])/(ends[p.step]-starts[p.step]));
      const t = ease(linear), rest = 1-t;
      const float = Math.sin(progress*Math.PI*3 + p.step)*5*rest;
      const x = p.at[0]*factor*rest;
      const y = (p.at[1]*rest - Math.sin(t*Math.PI)*80 + float)*factor;
      const scale = p.scale+(1-p.scale)*t;
      node.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotateY(${(rest*(p.step%2 ? -22:22)).toFixed(2)}deg) rotate(${(p.rotate*rest).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      if (node._label) {
        node._label.style.opacity = clamp(1-linear*2.3).toFixed(3);
        node._label.style.transform = `translateX(-50%) rotate(${(-p.rotate*rest).toFixed(2)}deg)`;
      }
    }
    if (lastCount!==completed) {
      counter.textContent = `${String(completed).padStart(2,'0')} / 05`;
      lastCount = completed;
    }
    if (lastPhase!==phase) {
      status.textContent = messages[phase];
      lastPhase = phase;
    }
    const note=completed===5 ? 'Ekipmanlar yerinde.' : notes[phase];
    if(sceneNote.textContent!==note)sceneNote.textContent=note;
    const done = progress>=.86;
    hero.classList.toggle('is-complete', done);
    scrollLabel.textContent = done ? 'Hizmetlerimize devam edin' : 'Kaydırın, ekipmanlar yerini alsın';
    hero.querySelector('.safety-scroll').setAttribute('aria-label', done ? 'İş güvenliği hizmetlerine geç' : 'Koruyucu ekipman animasyonunu bir adım ilerlet');
    hero.dataset.progress = progress.toFixed(3);
  }
  function readTarget() {
    return reduced.matches ? 1 : clamp((window.scrollY-top)/range);
  }
  function tick() {
    raf=0;
    target=readTarget();
    current = Math.abs(current-target)<.0002 ? target : current+(target-current)*.2;
    render(current);
    if (Math.abs(current-target)>.0002 && inView && !document.hidden) raf=requestAnimationFrame(tick);
  }
  function requestTick() {
    if (!raf) raf=requestAnimationFrame(tick);
  }
  function measure() {
    width=character.getBoundingClientRect().width;
    top=hero.getBoundingClientRect().top+window.scrollY;
    range=Math.max(1, hero.offsetHeight-viewport.offsetHeight);
    current=target=readTarget();
    render(current);
  }
  function configure() {
    hero.classList.toggle('is-enhanced', !reduced.matches);
    measure();
    const scrollButton=hero.querySelector('.safety-scroll');
    scrollButton.hidden=reduced.matches;
    hero.querySelector('.safety-replay').hidden=reduced.matches;
    hero.querySelector('.safety-skip').hidden=reduced.matches;
  }
  hero.querySelector('.safety-scroll').addEventListener('click',()=>{
    const next=ends.find(n=>n>readTarget()+.015);
    if (next!==undefined) window.scrollTo({top:top+range*(next+.018), behavior:'smooth'});
    else document.querySelector('.counter-section').scrollIntoView({behavior:'smooth'});
  });
  hero.querySelector('.safety-replay').addEventListener('click',()=>window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'}));
  function goToServices(event) {
    const section=document.getElementById('hizmetler');
    if (!section) return;
    event.preventDefault();
    section.scrollIntoView({behavior:reduced.matches?'instant':'smooth', block:'start'});
    const heading=section.querySelector('h2');
    if (heading) { heading.setAttribute('tabindex','-1'); heading.focus({preventScroll:true}); }
  }
  hero.querySelector('.safety-skip').addEventListener('click',goToServices);
  hero.querySelector('.safety-action.secondary').addEventListener('click',goToServices);
  window.addEventListener('scroll',requestTick,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  window.addEventListener('pageshow',measure);
  reduced.addEventListener('change',configure);
  mobile.addEventListener('change',measure);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestTick();});
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(viewport);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    if(inView)requestTick();
  }).observe(hero);
  configure();
})();
