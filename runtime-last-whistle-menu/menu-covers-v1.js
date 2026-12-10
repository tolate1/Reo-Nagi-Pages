/* Only the title-screen artwork rotates. This module does not read or write saves. */
(() => {
  'use strict';
  const stage = document.querySelector('#cover-stage');
  const overlay = document.querySelector('#overlay');
  const sheet = document.querySelector('#sheet');
  if (!stage || !overlay || !sheet) return;

  const playlist = ['01','02','04','05'];
  const hold = 8300;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const deck = document.createElement('div');
  deck.className = 'cover-deck';
  stage.append(deck);
  const frames = Array.from({length: 2}, () => {
    const node = document.createElement('div');
    node.className = 'cover-frame';
    deck.append(node);
    return node;
  });

  const preloads = new Map();
  function predecode(next, priority) {
    if (preloads.has(next)) return preloads.get(next);
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.fetchPriority = priority;
    img.src = 'assets/menu-covers/cover-' + playlist[next] + '.webp';
    const ready = img.decode().then(() => img.naturalWidth ? img : null).catch(() => null);
    ready.then(value => { if (!value) preloads.delete(next); });
    preloads.set(next, ready);
    return ready;
  }

  let front = 0, index = -1, timer = null, pending = null, generation = 0;
  const onTitle = () => !document.hidden && !overlay.hidden && sheet.dataset.kind === 'title';
  const shouldMove = () => onTitle() && !reduced.matches && !document.body.classList.contains('still');
  const canLoad = () => onTitle() && (index < 0 || shouldMove());

  function stopTimer() {
    clearTimeout(timer);
    timer = null;
  }

  function schedule(delay = hold) {
    stopTimer();
    if (pending || !canLoad()) return;
    if (index >= 0) predecode((index + 1) % playlist.length, 'low');
    timer = setTimeout(() => {
      timer = null;
      if (canLoad()) show((index + 1) % playlist.length);
    }, delay);
  }

  function finish() {
    if (!pending || !pending.ready) return;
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
    front = target;
    index = next;
    deck.dataset.cover = playlist[index];
    pending = null;
    schedule();
  }

  async function show(next) {
    if (!canLoad() || pending) return;
    const request = {next, target: 1 - front, token: ++generation, ready: false};
    pending = request;
    const img = await predecode(next, index < 0 ? 'high' : 'low');
    if (pending !== request || request.token !== generation) return;
    if (!img) { pending = null; schedule(); return; }
    if (!canLoad()) { pending = null; return; }
    request.ready = true;
    const node = frames[request.target];
    node.replaceChildren(img);
    node.className = 'cover-frame';
    if (!shouldMove()) { finish(); return; }
    node.classList.add('is-next','is-moving');
    if (index < 0) node.classList.add('is-first');
    request.endTimer = setTimeout(finish, index < 0 ? 640 : 1680);
  }

  deck.addEventListener('animationend', event => {
    if (pending?.ready && event.animationName === 'cover-reveal' && event.target === frames[pending.target]) finish();
  });

  function reconcile() {
    const moving = shouldMove();
    deck.dataset.playing = String(moving);
    if (!canLoad()) {
      stopTimer();
      if (pending?.ready) finish();
      else if (pending) { pending = null; ++generation; }
    }
    if (!canLoad() || pending || timer !== null) return;
    schedule(index < 0 ? 0 : hold);
  }

  const watch = new MutationObserver(reconcile);
  watch.observe(overlay, {attributes:true, attributeFilter:['hidden']});
  watch.observe(sheet, {attributes:true, attributeFilter:['data-kind']});
  watch.observe(document.body, {attributes:true, attributeFilter:['class']});
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener('change', reconcile);
  reconcile();
})();
