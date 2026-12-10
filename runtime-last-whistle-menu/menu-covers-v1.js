/* Menu light and architecture are static; only the approved cast alpha plates rotate. */
(() => {
  'use strict';
  const stage = document.querySelector('#cover-stage');
  const overlay = document.querySelector('#overlay');
  const sheet = document.querySelector('#sheet');
  if (!stage || !overlay || !sheet) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => motion.matches || document.body.classList.contains('still');
  const hold = 6500;
  const cards = ['01','02','04','05','06','07','08'];
  const deck = Object.assign(document.createElement('div'),{className:'fixed-cover'});
  const scene = Object.assign(document.createElement('div'),{className:'fixed-cover-window'});
  scene.append(stage.querySelector('.cover-glass'));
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
    img.src = 'assets/menu-cutouts/cast-' + id + '.webp';
    const promise = img.decode().then(() => img).catch(() => {cache.delete(id); return null;});
    cache.set(id,promise);
    return promise;
  }
  let bag = [], last = '', timer = 0, active = false, epoch = 0, current = null, busy = false;
  function shuffled() {
    const pool = cards.slice();
    for(let i=pool.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    if(pool[0]===last) pool.push(pool.shift());
    return pool;
  }
  const visible = () => active && !document.hidden;
  function schedule(ms = hold) {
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
    const outFade = outgoing && !still() ? await fade(outgoing,[{opacity:1},{opacity:0}],245) : null;
    if (token !== epoch) return;
    if (!visible()) {outFade?.cancel();busy=false;schedule();return;}
    cast.replaceChildren(decoded);
    deck.dataset.cover = id;
    current = last = id;
    bag.shift();
    if (!still()) {
      const inFade = await fade(decoded,[{opacity:0},{opacity:1}],410);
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
      cast.getAnimations({subtree:true}).forEach(a=>a.cancel());
      cast.replaceChildren();
      bag=shuffled();
      if(active) schedule(0);
    } else if (active) {
      if(still()) cast.getAnimations({subtree:true}).forEach(a=>a.finish());
      schedule(current?hold:0);
    }
  }
  new MutationObserver(reconcile).observe(overlay,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(reconcile).observe(sheet,{attributes:true,attributeFilter:['data-kind']});
  new MutationObserver(reconcile).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',reconcile);
  motion.addEventListener('change',reconcile);
  reconcile();
})();
