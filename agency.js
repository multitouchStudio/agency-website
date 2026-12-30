(() => {
 const preference = matchMedia('(prefers-reduced-motion: no-preference)');
 const update = () => { document.body.dataset.ambient = (!document.hidden && preference.matches) ? 'running' : 'paused'; };
 document.addEventListener('visibilitychange', update);
 preference.addEventListener?.('change', update);
 update();
})();
if(document.querySelector('.demo-picks')){
(() => {
  const card = document.querySelector('.example');
  const body = card.querySelector('.demo-body');
  const title = card.querySelector('#demo-problem');
  const tip = card.querySelector('#demo-tip');
  const controls = card.querySelector('.demo-controls');
  const timerBar = card.querySelector('.demo-timer span');
  const timerTrack = timerBar.parentElement;
  const buttons = Array.from(card.querySelectorAll('.demo-pick'));
  const bars = Array.from(card.querySelectorAll('.example-trace i'));
  const preference = matchMedia('(prefers-reduced-motion: no-preference)');
  const scenes = [
    {title:'Slow product pages', tip:'Check whether your main product image is slowing the page.', bars:[84,50,67]},
    {title:'Cart and drawer disagree', tip:'Try the same product variant in the cart drawer and on the full cart page.', bars:[52,86,61]},
    {title:'A theme section is hard to edit', tip:'Check whether the theme editor exposes a setting before editing the code.', bars:[67,43,82]}
  ];
  const interval = 5400;
  let current = 0, autoplay = preference.matches, onscreen = !('IntersectionObserver' in window), hovering = false;
  let time = null, timerMotion = null, contentMotion = null, barMotions = [];
  function show(index, announce) {
    current = index;
    const item = scenes[index];
    body.setAttribute('aria-live', announce?'polite':'off');
    title.textContent = item.title;
    tip.textContent = item.tip;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i===index)));
    bars.forEach((bar,i) => bar.style.setProperty('--fill', item.bars[i]+'%'));
    contentMotion?.cancel();
    barMotions.forEach(a => a.cancel());
    if (preference.matches && typeof body.animate === 'function') {
      contentMotion = body.animate([{opacity:.32,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.18,.72,.27,1)'});
      barMotions = bars.map((bar,i) => bar.animate([{transform:'scaleX(.18)'},{transform:'scaleX(1)'}],{duration:420,delay:i*60,fill:'backwards',easing:'cubic-bezier(.18,.75,.25,1)'}));
    }
  }
  function stopTimer() {
    clearTimeout(time);
    time = null;
    timerMotion?.cancel();
    timerMotion = null;
  }
  function updateTimer() {
    stopTimer();
    const running = autoplay && preference.matches && onscreen && !hovering && !document.hidden;
    timerTrack.hidden = !running;
    if (!running) return;
    if (typeof timerBar.animate === 'function') {
      timerMotion = timerBar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:interval,fill:'forwards'});
    }
    time = setTimeout(() => {
      show((current+1)%scenes.length,false);
      updateTimer();
    },interval);
  }
  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    autoplay = false;
    show(index,true);
    updateTimer();
  }));
  card.addEventListener('focusin',e=>{
    if (!card.contains(e.relatedTarget)) {
      autoplay = false;
      updateTimer();
    }
  });
  card.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'){hovering=true;updateTimer();}
  },{passive:true});
  card.addEventListener('pointerleave',()=>{
    hovering=false;updateTimer();
  },{passive:true});
  document.addEventListener('visibilitychange',updateTimer);
  preference.addEventListener?.('change',()=>{
    autoplay=false;
    contentMotion?.cancel();
    barMotions.forEach(a=>a.cancel());
    updateTimer();
  });
  if('IntersectionObserver' in window){
    const observer = new IntersectionObserver(entries=>{
      onscreen=entries.some(x=>x.isIntersecting && x.intersectionRatio>=.25);
      updateTimer();
    },{threshold:[0,.25]});
    observer.observe(card);
  }
  controls.hidden=false;
  updateTimer();
})();


}
// Keep the full navigation available when JavaScript is disabled.
(() => {
  const nav = document.querySelector('.mast nav');
  if (!nav) return;
  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'menu-toggle';
  nav.id ||= 'site-navigation';
  menu.setAttribute('aria-controls', nav.id);
  const setOpen = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
  };
  setOpen(false);
  nav.before(menu);
  menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  nav.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
  matchMedia('(max-width: 900px)').addEventListener?.('change', () => setOpen(false));
})();
