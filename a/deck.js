// Scale-to-fit, click builds, keyboard navigation and speaker notes. No dependencies.
// Keys: → / Space / PgDn / click  next · ← / PgUp back · Home / End · N notes · M headings
// A slide with data-steps="n" has clicks 0…n. Inside it, [data-step="k"] shows from click k and
// [data-until="k"] hides from click k. Notes: <aside class="notes"><p data-step="k">…</p></aside>.
(() => {
  const deck = document.getElementById('deck');
  const slides = Array.from(deck.querySelectorAll('.slide'));
  const panel = document.getElementById('notes');
  const W = 1920, H = 1080;
  deck.insertAdjacentHTML('beforeend', '<div class="progress" aria-hidden="true"><i></i></div>');
  const bar = deck.querySelector('.progress');

  // the headings menu: a small button fixed to the top right of the screen (outside the scaled stage, so it is never
  // cropped) opens the list of chapters; a click jumps there. Key M opens it too, Esc closes it.
  document.body.insertAdjacentHTML('beforeend', '<button class="toc-btn" type="button" aria-label="Headings" aria-expanded="false"><i></i><i></i><i></i></button>' +
    '<nav class="toc" aria-label="Headings" hidden><b>Headings</b><ol>' +
    slides.map((s, i) => `<li><button type="button" data-i="${i}"><i>${String(i + 1).padStart(2, '0')}</i>${s.dataset.chapter || ''}</button></li>`).join('') + '</ol></nav>');
  const tocBtn = document.querySelector('.toc-btn'), toc = document.querySelector('.toc'), tocItems = [...toc.querySelectorAll('button')];
  const tocOpen = open => { toc.hidden = !open; tocBtn.setAttribute('aria-expanded', open); tocBtn.classList.toggle('open', open); };
  tocBtn.addEventListener('click', () => tocOpen(toc.hidden));
  toc.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { tocOpen(false); go(+b.dataset.i); } });
  document.addEventListener('pointerdown', e => { if (!toc.hidden && !e.target.closest('.toc, .toc-btn')) tocOpen(false); });

  function fit() {
    deck.style.setProperty('--scale', window.innerHeight / H);   // the slide fills the screen top to bottom; a narrower screen trims the sides
  }

  const stepsOf = s => parseInt(s.dataset.steps || '0', 10);
  let index = 0, step = 0;

  function render() {
    const s = slides[index];
    slides.forEach((el, i) => el.classList.toggle('is-active', i === index));
    s.dataset.at = step;   // lets CSS run a moment only on its own click
    s.querySelectorAll('[data-step]:not(.notes p)').forEach(el => el.classList.toggle('on', step >= +el.dataset.step));
    s.querySelectorAll('[data-until]').forEach(el => el.classList.toggle('gone', step >= +el.dataset.until));
    const notes = s.querySelector('.notes');
    const line = notes && (notes.querySelector(`p[data-step="${step}"]`) || (!notes.querySelector('p') && notes));
    const count = stepsOf(s) ? ` · click ${step + 1} of ${stepsOf(s) + 1}` : '';
    panel.textContent = `${index + 1} / ${slides.length}${count}  ·  ${line ? line.textContent.trim() : ''}`;
    history.replaceState(null, '', `#${index + 1}${step ? '.' + step : ''}`);
    bar.style.setProperty('--p', ((index + (step + 1) / (stepsOf(s) + 1)) / slides.length).toFixed(4));
    tocItems.forEach((b, i) => b.classList.toggle('now', i === index));
    slides.forEach((el, i) => { if (i !== index) el.querySelectorAll('.morphed').forEach(m => m.classList.remove('morphed')); });
  }

  // ── Morph: an element with data-morph="key" that is showing on the slide you leave glides into the
  // element with the same key on the slide you arrive at (position, size, type size, corners, color).
  const shown = el => !el.closest('[data-step]:not(.on), [data-until].gone');
  const box = el => {
    const r = el.getBoundingClientRect(), d = deck.getBoundingClientRect(), k = d.width / W, cs = getComputedStyle(el);
    return { x: (r.left - d.left) / k, y: (r.top - d.top) / k, w: r.width / k, h: r.height / k,
             fontSize: cs.fontSize, borderRadius: cs.borderRadius, backgroundColor: cs.backgroundColor, color: cs.color };
  };
  const snapshot = slide => new Map([...slide.querySelectorAll('[data-morph]')].filter(shown).map(el => [el.dataset.morph, box(el)]));
  function morph(from) {
    let moved = false;
    if (!from.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    slides[index].querySelectorAll('[data-morph]').forEach(el => {
      const a = from.get(el.dataset.morph);
      if (!a || !shown(el)) return;
      // measure where it rests: drop earlier morphs, and hold its own CSS entrance for a moment (it restarts after)
      el.getAnimations().forEach(x => { if (!(x instanceof CSSAnimation) && !(x instanceof CSSTransition)) x.cancel(); });
      el.style.animation = 'none';
      const b = box(el);
      el.style.animation = '';
      const frame = (o, t) => ({ transform: t, width: o.w + 'px', height: o.h + 'px', fontSize: o.fontSize,
        borderRadius: o.borderRadius, backgroundColor: o.backgroundColor, color: o.color, opacity: 1 });
      el.classList.add('morphed');
      el.animate([frame(a, `translate(${a.x - b.x}px, ${a.y - b.y}px)`), frame(b, 'translate(0, 0)')],
        { duration: 1000, easing: 'cubic-bezier(.65, 0, .35, 1)' });
      moved = true;
    });
    return moved;
  }

  function go(n, at = 0) {
    if (!slides.length) return;
    const from = slides[index], target = Math.max(0, Math.min(slides.length - 1, n));
    const snap = target !== index && from.classList.contains('is-active') ? snapshot(from) : new Map();
    const to = slides[target], forward = target > index;
    // how the camera moves between the two slides: 'dive' pushes into the focus of the old slide ([data-focus]),
    // 'zoomout' pulls back from it, anything else drifts the old slide off to the left
    const kind = target === index ? '' : forward ? (to.dataset.enter || 'push') : (from.dataset.enter === 'dive' ? 'zoomout' : from.dataset.enter === 'zoomout' ? 'dive' : 'back');
    if (target !== index) {
      const f = [...from.querySelectorAll('[data-focus]')].find(shown);
      const origin = f ? (b => `${b.x + b.w / 2}px ${b.y + b.h / 2}px`)(box(f)) : '';
      from.style.transformOrigin = origin; to.style.transformOrigin = origin;
      const kinds = ['dive', 'zoomout', 'push', 'back'];
      from.classList.remove(...kinds.map(k => 'leave-' + k));
      from.classList.add('is-leaving', 'leave-' + kind);
      clearTimeout(from._leave); from._leave = setTimeout(() => from.classList.remove('is-leaving', 'leave-' + kind), 900);
      to.classList.remove('is-leaving', ...kinds.map(k => 'leave-' + k), ...kinds.map(k => 'enter-' + k));
      // the arriving slide builds in from scratch, so its first lines always rise in after the old slide has gone
      to.querySelectorAll('[data-step].on, [data-until].gone').forEach(el => { if (!el.matches('[data-morph]') && !el.querySelector('[data-morph]')) el.classList.remove('on', 'gone'); });
      void to.offsetWidth;
      to.classList.add('entering'); clearTimeout(to._enter); to._enter = setTimeout(() => to.classList.remove('entering', ...kinds.map(k => 'enter-' + k)), 1400);
    }
    index = target;
    step = at === 'end' ? stepsOf(slides[index]) : Math.max(0, Math.min(stepsOf(slides[index]), at));
    render();
    const moved = morph(snap);
    // a camera move on the arriving slide too, unless a piece is carried across in a plain push (a moving parent would throw it off)
    if (kind && (!moved || kind === 'dive' || kind === 'zoomout')) to.classList.add('enter-' + kind);
  }

  window.__deck = { go: (n, at) => go(n, at), next: () => next(), prev: () => prev(), get index() { return index; }, get step() { return step; }, get count() { return slides.length; },
    // build the current slide in again from scratch (used when the master shows this deck after it was prepared while hidden)
    replay() {
      const s = slides[index];
      s.classList.remove('is-active', 'entering');
      s.querySelectorAll('[data-step].on, [data-until].gone').forEach(el => el.classList.remove('on', 'gone'));
      void s.offsetWidth;
      s.classList.add('entering'); clearTimeout(s._enter); s._enter = setTimeout(() => s.classList.remove('entering'), 1400);
      render();
    } };
  const next = () => (step < stepsOf(slides[index]) ? (step++, render()) : index < slides.length - 1 && go(index + 1));   // the last click stays put
  const prev = () => (step > 0 ? (step--, render()) : index > 0 && go(index - 1, 'end'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !toc.hidden) { tocOpen(false); return; }
    if (e.key === 'm' || e.key === 'M') { tocOpen(toc.hidden); return; }
    if (!toc.hidden) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
    if (e.key === 'Home') go(0);
    if (e.key === 'End') go(slides.length - 1, 'end');
    if (e.key === 'n' || e.key === 'N') panel.hidden = !panel.hidden;
  });
  // a click on the slide moves on, except on buttons (the room question)
  deck.addEventListener('click', (e) => { if (!e.target.closest('button')) next(); });

  // 01 · the question to the room: one answer, kept for a callback later in the deck
  const pick = document.getElementById('room-pick');
  if (pick) {
    const mark = v => pick.querySelectorAll('button').forEach(b => b.classList.toggle('picked', b.dataset.v === v));
    mark(localStorage.getItem('wg-room-answer'));
    pick.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const v = b.classList.contains('picked') ? '' : b.dataset.v;
      localStorage.setItem('wg-room-answer', v); mark(v);
    });
  }

  // 01 · the audience's own school: data-school / data-year / data-cohort on the slide,
  // or ?school=…&year=…&cohort=… in the URL (the URL wins). One dot per student, one of them picked.
  const prob = deck.querySelector('.s-problem');
  if (prob) {
    const q = new URLSearchParams(location.search);
    const val = k => q.get(k) || prob.dataset[k];
    prob.querySelectorAll('[data-fill]').forEach(el => { el.textContent = val(el.dataset.fill); });
    const n = Math.max(20, Math.min(240, parseInt(val('cohort'), 10) || 120));
    const cols = n <= 60 ? 10 : n <= 150 ? 15 : 20;
    const dots = document.getElementById('pr-dots');
    dots.style.setProperty('--cols', cols);
    const me = Math.floor(Math.ceil(n / cols) / 2) * cols + Math.floor(cols / 2) + 2;
    dots.innerHTML = Array.from({ length: n }, (_, i) =>
      `<i class="${i === me ? 'me' : ''}" style="--d:${(200 + i * (1400 / n)).toFixed(0)}ms"></i>`).join('');
    // the bridge to Maya calls back to this class: same school, same count, the same student lit
    const every = deck.querySelector('.s-maya');
    if (every) {
      every.querySelectorAll('[data-fill]').forEach(el => { el.textContent = val(el.dataset.fill); });
      const ed = document.getElementById('evm-dots');
      ed.style.setProperty('--cols', cols);
      ed.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === me ? 'me' : ''}"></i>`).join('');
    }
  }

  // every slide sits on the same slow violet light (style.css .aura), unless it brings its own
  slides.forEach(s => { if (!s.querySelector(':scope > .aura')) s.insertAdjacentHTML('afterbegin', '<div class="aura" aria-hidden="true"><i></i><i></i><i></i></div>'); });

  // cards with depth lean a little toward the pointer (--rx / --ry, read in style.css)
  deck.addEventListener('pointermove', (e) => {
    const r = deck.getBoundingClientRect();
    deck.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 8).toFixed(2) + 'deg');
    deck.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 6).toFixed(2) + 'deg');
  });

  window.addEventListener('resize', fit);
  fit();
  const [n, at] = location.hash.slice(1).split('.').map(x => parseInt(x, 10));
  go((n || 1) - 1, at || 0);
})();
