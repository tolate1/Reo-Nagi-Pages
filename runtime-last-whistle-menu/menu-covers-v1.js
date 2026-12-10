/* One fixed school composition. Lighting plates and original cast change independently. */
(() => {
  'use strict';
  const stage = document.querySelector('#cover-stage');
  const overlay = document.querySelector('#overlay');
  const sheet = document.querySelector('#sheet');
  if (!stage || !overlay || !sheet) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => motion.matches || document.body.classList.contains('still');
  const interval = 7000;
  const moods = ['violet','rain','blue','amber'];
  const motions = ['glass','breath','shutter'];
  let lastMotion = '', motionBag = [];
  function nextMotion(){
    if(!motionBag.length) motionBag = shuffled(motions,lastMotion);
    return lastMotion = motionBag.shift();
  }
  const clock = () => performance.now();
  let startedAt = 0, lastMood = '', moodBag = [];
  function nextMood(){
    if(!moodBag.length) moodBag = shuffled(moods,lastMood);
    return moodBag.shift();
  }
  const cards = ['01','02','04','05','06','07','08'];
  const deck = Object.assign(document.createElement('div'),{className:'fixed-cover'});
  const scene = Object.assign(document.createElement('div'),{className:'fixed-cover-window'});
  const lighting = document.createElement('div');
  lighting.className = 'cover-lighting';
  lighting.replaceChildren(...moods.map(mood => {
    const plate = document.createElement('div');
    plate.className = 'cover-light-plate';
    plate.dataset.mood = mood;
    return plate;
  }));
  const sweep = document.createElement('div');
  sweep.className = 'cover-light-sweep';
  scene.append(stage.querySelector('.cover-glass'),lighting,sweep);
  const cast = Object.assign(document.createElement('div'),{className:'fixed-cover-cast'});
  deck.append(scene,cast);
  stage.append(deck);
  stage.classList.add('has-fixed-cover');
  const cache = new Map();
  function predecode(id) {
    if (cache.has(id)) return cache.get(id);
    const img = new Image();
    img.alt = '';
    img.className = 'fixed-cover-actor';
    img.decoding = 'async';
    img.src = 'assets/menu-cast-clean/cast-' + id + '.webp';
    const promise = img.decode().then(() => img).catch(() => {cache.delete(id); return null;});
    cache.set(id,promise);
    return promise;
  }
  let bag = [], last = '', timer = 0, active = false, epoch = 0, current = null, busy = false;
  function shuffled(source = cards, except = last) {
    const pool = source.slice();
    for(let i=pool.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    if(pool[0]===except) pool.push(pool.shift());
    return pool;
  }
  const visible = () => active && !document.hidden;
  function schedule(ms = current ? Math.max(0,startedAt+interval-clock()) : 0) {
    clearTimeout(timer);
    if (!visible() || busy || (current && still())) return;
    if (!bag.length) bag = shuffled();
    if (current) predecode(bag[0]);
    timer = setTimeout(show,ms);
  }
  async function fade(node,keyframes,duration) {
    const anim = node.animate(keyframes,{duration,easing:'ease-in-out',fill:'both'});
    try {await anim.finished;} catch {}
    return anim;
  }
  async function show() {
    if (!visible() || busy || (current && still())) return;
    const token = epoch, id = bag[0];
    busy = true;
    const decoded = await predecode(id);
    if (token !== epoch) return;
    if (!visible() || (current && still())) {busy = false; schedule(); return;}
    if(!decoded) {busy = false; bag.shift(); schedule(1500); return;}
    const outgoing = cast.firstElementChild;
    startedAt = clock();
    const mode = outgoing && !still() ? nextMotion() : null;
    if (mode) {
      deck.dataset.motion = mode;
      if(mode==='glass') sweep.animate([
        {transform:'translateX(-35%)',opacity:0},
        {transform:'translateX(-12%)',opacity:.55,offset:.24},
        {transform:'translateX(54%)',opacity:.36,offset:.66},
        {transform:'translateX(100%)',opacity:0}
      ],{duration:810,easing:'cubic-bezier(.23,.63,.26,1)'});
      if(mode==='breath') sweep.animate([{opacity:0},{opacity:.34,offset:.35},{opacity:0}],{duration:760,easing:'ease-in-out'});
      if(mode==='shutter') sweep.animate([
        {transform:'translateX(-12%)',opacity:0},
        {transform:'translateX(4%)',opacity:.65,offset:.2},
        {transform:'translateX(82%)',opacity:0}
      ],{duration:535,easing:'cubic-bezier(.3,.04,.35,1)'});
    }
    const outFade = outgoing && !still() ? await fade(outgoing,[{opacity:1},{opacity:0}],245) : null;
    if (token !== epoch) return;
    if (!visible()) {outFade?.cancel();busy=false;schedule();return;}
    const plate = document.createElement('div');
    plate.className = 'fixed-cover-plate';
    plate.dataset.pose = id;
    plate.append(decoded);
    cast.replaceChildren(plate);
    const mood = nextMood();
    if (!outgoing || still()) lighting.classList.add('immediate');
    deck.dataset.mood = lastMood = mood;
    if (lighting.classList.contains('immediate'))
      requestAnimationFrame(()=>requestAnimationFrame(()=>lighting.classList.remove('immediate')));
    deck.dataset.cover = id;
    current = last = id;
    bag.shift();
    if (!still()) {
      const reveal = mode==='shutter' && outgoing ? [
        {opacity:.96,clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},
        {opacity:1,clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}
      ] : [{opacity:0},{opacity:1}];
      const inFade = await fade(plate,reveal,mode==='shutter'?380:410);
      inFade.cancel();
    }
    if (token !== epoch) return;
    busy = false;
    schedule();
  }
  function reconcile() {
    const open = !overlay.hidden && sheet.dataset.kind==='title';
    if (active !== open) {
      active=open;
      epoch++;
      busy=false;
      clearTimeout(timer);
      current=null;
      delete deck.dataset.cover;
      delete deck.dataset.mood;
      delete deck.dataset.motion;
      scene.getAnimations({subtree:true}).forEach(a=>a.cancel());
      cast.getAnimations({subtree:true}).forEach(a=>a.cancel());
      cast.replaceChildren();
      bag=shuffled();
      moodBag=shuffled(moods,lastMood);
      motionBag=shuffled(motions,lastMotion);
      if(active) schedule(0);
    } else if (active) {
      if(still()) {
        sweep.getAnimations().forEach(a=>a.cancel());
        cast.getAnimations({subtree:true}).forEach(a=>a.finish());
      }
      if (!document.hidden && current && clock()>startedAt+interval) startedAt=clock();
      schedule();
    }
  }
  new MutationObserver(reconcile).observe(overlay,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(reconcile).observe(sheet,{attributes:true,attributeFilter:['data-kind']});
  new MutationObserver(reconcile).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',reconcile);
  motion.addEventListener('change',reconcile);
  reconcile();
})();
