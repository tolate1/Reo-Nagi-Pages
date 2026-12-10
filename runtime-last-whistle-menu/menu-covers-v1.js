/* The title stage is immutable. Only transparent character plates transition. */
(() => {
  'use strict';
  const stage = document.querySelector('#cover-stage');
  const overlay = document.querySelector('#overlay');
  const sheet = document.querySelector('#sheet');
  if (!stage || !overlay || !sheet) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => motion.matches || document.body.classList.contains('still');
  const hold = 6500;
  // All of these use the same school plate; no opaque cover enters the carousel.
  const cards = [
    {id:'duo', cast:['nagi','reo']},
    {id:'after-class', cast:['nagi','reo-casual']},
    {id:'reo-front', cast:['reo','nagi']}
  ];
  const deck = Object.assign(document.createElement('div'),{className:'fixed-cover'});
  const window = Object.assign(document.createElement('div'),{className:'fixed-cover-window'});
  const glass = stage.querySelector('.cover-glass');
  deck.append(window);
  // Move, rather than duplicate, the original backdrop. Its position and pixels never animate.
  window.append(glass);
  stage.append(deck);
  stage.classList.add('has-fixed-cover');
  const load = new Map();
  function portrait(name) {
    if (load.has(name)) return load.get(name);
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.src = 'assets/menu-portraits/' + name + '.webp';
    const promise = img.decode().then(() => img).catch(() => {load.delete(name); return null;});
    load.set(name,promise);
    return promise;
  }
  let bag = [], last = '', timer = 0, active = false, epoch = 0, current = null, busy = false;
  function shuffled() {
    const pool = cards.slice();
    for(let i=pool.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    if(pool[0].id===last) pool.push(pool.shift());
    return pool;
  }
  const visible = () => active && !document.hidden;
  function schedule(ms = hold) {
    clearTimeout(timer);
    if (!visible() || busy || (current && still())) return;
    if (!bag.length) bag = shuffled();
    if (current) bag[0].cast.forEach(portrait);
    timer = setTimeout(show,ms);
  }
  const waitOn = async jobs => {await Promise.allSettled(jobs.map(animation => animation.finished));};
  function fade(node,keyframes,duration) {
    return node.animate(keyframes,{duration,easing:'ease-in-out',fill:'both'});
  }
  async function show() {
    if (!visible() || busy || (current && still())) return;
    const token = epoch, card = bag[0];
    busy = true;
    const decoded = await Promise.all(card.cast.map(portrait));
    if (token !== epoch) return;
    if (!visible() || (current && still())) {busy = false; schedule(); return;}
    if(decoded.some(img=>!img)) {busy = false; bag.shift(); schedule(1500); return;}
    const slots = ['near','far'];
    const retiring = Array.from(window.querySelectorAll('.fixed-cover-actor')).filter(node => card.cast[slots.indexOf(node.dataset.slot)] !== node.dataset.actor);
    if (!still()) await waitOn(retiring.map(node=>fade(node,[{opacity:1},{opacity:0}],260)));
    if (token !== epoch) return;
    if (!visible()) {retiring.forEach(n=>n.getAnimations().forEach(a=>a.cancel()));busy=false;schedule();return;}
    retiring.forEach(node=>node.remove());
    const entering = [];
    slots.forEach((slot,i) => {
      if(window.querySelector('[data-slot="'+slot+'"]')) return;
      const actor = decoded[i].cloneNode();
      actor.className = 'fixed-cover-actor';
      actor.dataset.slot = slot;
      actor.dataset.actor = card.cast[i];
      window.append(actor);
      entering.push(actor);
    });
    deck.dataset.cover = card.id;
    current = last = card.id;
    bag.shift();
    if (!still()) await waitOn(entering.map(node=>fade(node,[{opacity:0},{opacity:1}],410)));
    if (token !== epoch) return;
    entering.forEach(n=>n.getAnimations().forEach(a=>a.cancel()));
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
      window.querySelectorAll('.fixed-cover-actor').forEach(node=>node.remove());
      bag=shuffled();
      if(active) schedule(0);
    } else if (active) {
      if(still()) deck.getAnimations({subtree:true}).forEach(a=>a.finish());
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
