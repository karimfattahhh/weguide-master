// 05 · Maya's journey: the six-step line at the bottom follows the click, Maya's badge rides it,
// and Maya's record on the right builds up one piece per step.
(() => {
  const slide = document.querySelector('.s-journey');
  if (!slide) return;
  const nodes = [...slide.querySelectorAll('.mj-track li')], track = slide.querySelector('.mj-track');
  function sync() {
    // click 0 meets Maya, click 1 is "before WeGuide", clicks 2–7 are the six steps, click 8 is back to the Tower
    const at = +slide.dataset.at || 0, i = Math.min(6, Math.max(1, at - 1)) - 1;
    nodes.forEach((n, j) => { n.classList.toggle('done', at >= 2 && j < i || at === 8); n.classList.toggle('now', at >= 2 && at <= 7 && j === i); });
    track.style.setProperty('--x', at <= 1 ? 0 : at === 8 ? 1 : i / 5);
    // Maya's record: the newest piece is open, the rest fold above it; the counter follows
    const items = [...slide.querySelectorAll('.mj-rec > ol > li')];
    items.forEach(li => li.classList.toggle('now', +li.dataset.step === at));
    const n = items.filter(li => +li.dataset.step <= at).length, c = slide.querySelector('.mj-count b');
    if (c && at <= 7) { c.textContent = n; c.nextElementSibling.textContent = n === 1 ? 'piece' : 'pieces'; }
  }
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
  sync();
})();
