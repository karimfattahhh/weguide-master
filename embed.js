// Loaded first by each deck copy inside the master presentation (a/, b/, j/).
// 1. Lets the master pause a deck's rendering while it is hidden (requestAnimationFrame is held, videos pause).
// 2. Sends keys and plain clicks to the master, which decides what comes next; buttons and links still work.
(function () {
  if (window.parent === window) return;
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  let paused = false, n = 0; const held = new Map();
  window.requestAnimationFrame = cb => { if (!paused) return raf(cb); const k = 'h' + (++n); held.set(k, cb); return k; };
  window.cancelAnimationFrame = k => { if (typeof k === 'string') held.delete(k); else caf(k); };
  window.__wgPause = () => {
    paused = true;
    document.querySelectorAll('video').forEach(v => { if (!v.paused) { v.dataset.wgHeld = '1'; v.pause(); } });
  };
  window.__wgResume = () => {
    if (paused) { paused = false; const cbs = [...held.values()]; held.clear(); cbs.forEach(cb => raf(cb)); }
    document.querySelectorAll('video[data-wg-held]').forEach(v => { delete v.dataset.wgHeld; v.play().catch(() => {}); });
  };
  window.addEventListener('keydown', e => {
    if (!e.isTrusted || e.target.matches?.('textarea, input:not([type=range])')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    parent.postMessage({ wgm: 'key', key: e.key }, '*');
  }, true);
  window.addEventListener('click', e => {
    if (!e.isTrusted) return;
    if (e.target.closest('button, a, input, select, textarea, label, video, [data-click], .mods li, .level, .tool')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    parent.postMessage({ wgm: 'click' }, '*');
  }, true);
  // a slider keeps the arrow keys only while it is being dragged
  document.addEventListener('pointerup', e => { if (e.target.matches?.('input[type=range]')) setTimeout(() => e.target.blur(), 0); }, true);
  document.documentElement.classList.add('in-master');
})();
