/* Only title-screen artwork rotates; no application or save state is touched. */
(() => {
  'use strict';
  const stage = document.querySelector('#cover-stage');
  const overlay = document.querySelector('#overlay');
  const sheet = document.querySelector('#sheet');
  if (!stage || !overlay || !sheet) return;
  const approved = ['01','02','04','05','06','07','08'];
  const hold = 6500;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const deck = document.createElement('div');
  deck.className = 'cover-deck';
  stage.append(deck);
  const viewport = document.createElement('div');
  viewport.className = 'cover-window';
  deck.append(viewport);
  const frames = Array.from({length: 2}, () => {
    const node = document.createElement('div');
    node.className = 'cover-frame';
    viewport.append(node);
    return node;
  });

  const preloads = new Map();
  function predecode(id, priority) {
    if (preloads.has(id)) return preloads.get(id);
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.fetchPriority = priority;
    img.src = 'assets/menu-covers/cover-' + id + '.webp';
    const ready = img.decode().then(() => img.naturalWidth ? img : null).catch(() => null);
    ready.then(value => { if (!value && preloads.get(id) === ready) preloads.delete(id); });
    preloads.set(id, ready);
    return ready;
  }

  let bag = [], front = 0, current = null, lastShown = null, pending = null;
  let timer = null, menuOpen = false, generation = 0;
  const titleExists = () => !overlay.hidden && sheet.dataset.kind === 'title';
  const onTitle = () => menuOpen && !document.hidden;
  const shouldMove = () => onTitle() && !reduced.matches && !document.body.classList.contains('still');
  const canLoad = () => onTitle() && (!current || shouldMove());

  function shuffle(except) {
    const ids = [...approved];
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i],ids[j]] = [ids[j],ids[i]];
    }
    if (ids[0] === except) {
      const j = 1 + Math.floor(Math.random() * (ids.length - 1));
      [ids[0],ids[j]] = [ids[j],ids[0]];
    }
    return ids;
  }
  function peek() {
    if (!bag.length) bag = shuffle(lastShown);
    return bag[0];
  }

  function stopTimer() {
    clearTimeout(timer);
    timer = null;
  }

  function schedule(delay = hold) {
    stopTimer();
    if (pending || !canLoad()) return;
    if (current) predecode(peek(), 'low');
    timer = setTimeout(() => {
      timer = null;
      if (canLoad()) show(peek());
    }, delay);
  }

  function finish() {
    if (!onTitle() || !pending || !pending.ready) return;
    const {target, next, endTimer} = pending;
    clearTimeout(endTimer);
    for (const [k,node] of frames.entries()) {
      if (k === target) {
        node.classList.add('is-front');
        node.classList.remove('is-next','is-first');
      } else {
        node.className = 'cover-frame';
        node.replaceChildren();
      }
    }
    preloads.delete(current);
    front = target;
    current = lastShown = next;
    bag.shift();
    deck.dataset.cover = current;
    pending = null;
    schedule();
  }

  function beginReveal(request) {
    if (pending !== request || !onTitle()) return;
    if (!shouldMove()) { finish(); return; }
    const node = frames[request.target];
    if (!request.started) {
      node.classList.add('is-next','is-moving');
      if (!current) node.classList.add('is-first');
      request.started = true;
    }
    clearTimeout(request.endTimer);
    request.endTimer = setTimeout(finish, current ? 1680 : 640);
  }

  async function show(next) {
    if (!canLoad() || pending) return;
    const request = {next, target: 1 - front, token: ++generation, ready: false, started:false};
    pending = request;
    const img = await predecode(next, current ? 'low' : 'high');
    if (pending !== request || request.token !== generation) return;
    if (!img) { pending = null; schedule(); return; }
    request.ready = true;
    const node = frames[request.target];
    node.replaceChildren(img);
    node.className = 'cover-frame';
    beginReveal(request);
  }

  deck.addEventListener('animationend', event => {
    if (pending?.ready && event.animationName === 'cover-reveal' && event.target === frames[pending.target]) finish();
  });

  function reconcile() {
    const active = titleExists();
    if (active !== menuOpen) {
      menuOpen = active;
      ++generation;
      stopTimer();
      clearTimeout(pending?.endTimer);
      pending = null;
      preloads.clear();
      current = null;
      front = 0;
      delete deck.dataset.cover;
      for (const node of frames) { node.className = 'cover-frame'; node.replaceChildren(); }
      if (active) bag = shuffle(lastShown);
    }

    deck.dataset.playing = String(shouldMove());
    if (!onTitle()) {
      stopTimer();
      clearTimeout(pending?.endTimer);
      return;
    }
    if (pending?.ready) { beginReveal(pending); return; }
    if (!canLoad()) { stopTimer(); return; }
    if (!pending && timer === null) schedule(current ? hold : 0);
  }

  const watch = new MutationObserver(reconcile);
  watch.observe(overlay, {attributes:true, attributeFilter:['hidden']});
  watch.observe(sheet, {attributes:true, attributeFilter:['data-kind']});
  watch.observe(document.body, {attributes:true, attributeFilter:['class']});
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener('change', reconcile);
  reconcile();
})();
