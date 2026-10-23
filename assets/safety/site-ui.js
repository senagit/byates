/* Existing header/counter behavior, without a dependency on jQuery/particles. */
(() => {
  const header=document.querySelector('.main-header');
  const syncHeader=()=>header?.classList.toggle('is-scrolled',window.scrollY>70);
  window.addEventListener('scroll',syncHeader,{passive:true});
  syncHeader();
  const counters=[...document.querySelectorAll('.counter[data-count]')];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish=el=>{el.textContent=el.dataset.count;};
  if (!('IntersectionObserver' in window) || reduced) counters.forEach(finish);
  else {
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const el=entry.target, to=Number(el.dataset.count), start=performance.now();
      function tick(now) {
        const p=Math.min((now-start)/1600,1);
        el.textContent=Math.floor(to*(1-Math.pow(1-p,3)));
        if(p<1)requestAnimationFrame(tick);else finish(el);
      }
      requestAnimationFrame(tick);observer.unobserve(el);
    }),{threshold:.25});
    counters.forEach(el=>observer.observe(el));
  }
  const menu=document.getElementById('mainMenu');
  const toggle=document.querySelector('.navbar-toggler');
  toggle?.setAttribute('aria-label','Menüyü aç veya kapat');
  toggle?.setAttribute('aria-controls','mainMenu');
  toggle?.setAttribute('aria-expanded','false');
  // Offline fallback for the existing Bootstrap CDN script.
  toggle?.addEventListener('click',()=>{
    if(window.bootstrap)return;
    menu.classList.toggle('show');
    toggle.setAttribute('aria-expanded',String(menu.classList.contains('show')));
  });
  menu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
    if(window.bootstrap?.Collapse) bootstrap.Collapse.getInstance(menu)?.hide();
    else menu.classList.remove('show');
    toggle?.setAttribute('aria-expanded','false');
  }));
})();
