// WeGuide master presentation: one sequence of clicks across three decks.
// Each beat names a deck and a place in it. Moving within a deck uses the deck's own animation;
// moving to another deck fades its frame in over the last one. Hidden decks are paused.
(() => {
  if (window.top !== window) { document.documentElement.innerHTML = ''; return; }   // never run the master inside one of its own frames
  const range = (d, base, from, to, ch) => Array.from({ length: to - from + 1 }, (_, i) => ({ d, ...base, k: from + i, ch }));
  const BEATS = [
    ...range('a', { n: 1 }, 0, 8, 'The problem'),
    { d: 'a', n: 2, k: 0, ch: 'The promise' },
    ...range('a', { n: 3 }, 0, 2, 'The destination'),
    { d: 'a', n: 4, k: 0, ch: 'Where we are heading' },
    { d: 'a', n: 5, k: 0, ch: 'Where it lives' },
    ...range('j', { id: 'brand' }, 0, 1, 'WeGuide World'),
    ...range('j', { id: 'city' }, 0, 3, 'Every building has a job'),
    ...range('a', { n: 6 }, 0, 3, 'How it fits together'),
    ...range('a', { n: 7 }, 0, 1, 'Every school has a Maya'),
    ...range('j', { id: 'meet' }, 0, 1, 'Meet Maya'),
    ...range('j', { id: 'home' }, 0, 4, 'Breakfast at home'),
    { d: 'a', n: 8, k: 0, ch: "Maya's question" },
    ...range('j', { id: 'g10-free' }, 0, 2, 'She explores'),
    ...range('j', { id: 'g10-mission' }, 0, 3, 'She tries it for real'),
    { d: 'b', n: 9, k: 0, ch: 'Her reflection' },
    ...range('j', { id: 'counselor' }, 0, 4, 'See. Guide. Review.'),
    ...range('a', { n: 9 }, 0, 1, 'The real counselor screen'),
    { d: 'a', n: 10, k: 2, ch: 'The evidence' },
    { d: 'a', n: 10, k: 4, ch: 'The evidence' },
    ...range('j', { id: 'method' }, 0, 1, 'How the method works'),
    ...range('a', { n: 11 }, 0, 4, 'Every tool, the same five steps'),
    ...range('a', { n: 12 }, 0, 3, 'From one mission to three years'),
    ...range('a', { n: 13 }, 0, 3, 'Who gains'),
    ...range('a', { n: 14 }, 0, 1, 'What it takes at your school'),
    { d: 'b', n: 23, k: 0, ch: 'A second cohort' },
    ...range('j', { id: 'offer' }, 0, 1, 'The investment and the decision'),
    { d: 'j', id: 'end', k: 0, ch: 'Your future. With direction.' },
  ];

  const V = Date.now().toString(36);   // a fresh address each load, so the browser never restores an old frame location
  const school = location.search || '?school=Your%20school&cohort=120';
  const first = d => BEATS.find(b => b.d === d);
  const F = { a: document.getElementById('f-a'), j: document.getElementById('f-j'), b: document.getElementById('f-b') };
  const W = d => F[d].contentWindow;

  // ---- one adapter per deck: where it is, how to go somewhere, and its natural next / previous click
  const A = {
    a: {
      url: b => `a/index.html${school}&v=${V}#${b.n}.${b.k}`,
      ready: () => !!W('a').__deck,
      at: () => { const d = W('a').__deck; return { n: d.index + 1, k: d.step }; },
      steps: n => +(W('a').document.querySelectorAll('#deck .slide')[n - 1]?.dataset.steps || 0),
      go: b => W('a').__deck.go(b.n - 1, b.k),
      replay: () => W('a').__deck.replay(),
      next: () => W('a').__deck.next(), prev: () => W('a').__deck.prev(),
      same: (c, b) => c.n === b.n && c.k === b.k,
      isNext(c, b) { return (b.n === c.n && b.k === c.k + 1) || (b.n === c.n + 1 && b.k === 0 && c.k >= this.steps(c.n)); },
      isPrev(c, b) { return b.n === c.n && b.k === c.k - 1; },
    },
    j: {
      url: b => `j/index.html?v=${V}#${b.id}${b.k ? ':' + b.k : ''}`,
      ready: () => !!(W('j').deck && W('j').deck.SCENES),
      at: () => { const d = W('j').deck; return { id: d.SCENES[d.si].id, k: d.step }; },
      idx: id => W('j').deck.SCENES.findIndex(s => s.id === id),
      go(b) { W('j').deck.go(this.idx(b.id), b.k); },
      replay(b) { this.go(b); },   // re-entering the same scene replays its build and camera move, with everything already loaded
      next: () => W('j').deck.next(), prev: () => W('j').deck.prev(),
      same: (c, b) => c.id === b.id && c.k === b.k,
      isNext(c, b) {
        const S = W('j').deck.SCENES, i = this.idx(c.id);
        return (b.id === c.id && b.k === c.k + 1) || (this.idx(b.id) === i + 1 && b.k === 0 && c.k >= (S[i].steps || 1) - 1);
      },
      isPrev(c, b) { return b.id === c.id && b.k === c.k - 1; },
    },
    b: {
      url: b => `b/index.html?v=${V}#${b.n}`,
      ready: () => !!W('b').document.querySelector('.slide'),
      at: () => ({ n: parseInt((W('b').location.hash || '#1').slice(1), 10) || 1, k: 0 }),
      go: b => { W('b').location.hash = '#' + b.n; },
      replay() {},
      next() {}, prev() {},
      same: (c, b) => c.n === b.n,
      isNext: () => false, isPrev: () => false,
    },
  };

  let cur = 0, shown = null, ready = false;
  const bar = document.querySelector('#bar i');
  const pauseT = {};
  const pause = d => { try { W(d).__wgPause && W(d).__wgPause(); } catch (_) {} };
  const resume = d => { clearTimeout(pauseT[d]); try { W(d).__wgResume && W(d).__wgResume(); } catch (_) {} };
  const EASE_IN = 'cubic-bezier(.2,.7,.2,1)', EASE_OUT = 'cubic-bezier(.45,0,.25,1)';

  // Between decks: the new part comes forward and fades in over the old one, which steps back a little.
  // The old part stays opaque underneath, so the screen never washes out to white halfway through.
  function show(d, dir = 1) {
    if (shown === d) return;
    const to = F[d], from = shown && F[shown], was = shown;
    to.getAnimations().forEach(a => a.cancel());
    to.classList.remove('leaving'); to.classList.add('on');
    to.animate([{ opacity: 0, transform: `scale(${dir < 0 ? 0.965 : 1.04})` }, { opacity: 1, transform: 'none' }], { duration: 1100, easing: EASE_IN });
    if (from) {
      from.getAnimations().forEach(a => a.cancel());
      from.classList.remove('on'); from.classList.add('leaving');
      const out = from.animate([{ transform: 'none' }, { transform: `scale(${dir < 0 ? 1.03 : 0.975})` }], { duration: 1100, easing: EASE_OUT, fill: 'forwards' });
      out.onfinish = () => { out.cancel(); from.classList.remove('leaving'); if (shown !== was) pause(was); };
    }
    shown = d;
  }

  // While one part is on screen, the part that comes next is already set to its slide, so it is ready when it fades in.
  function prefetch(i) {
    const n = BEATS[i + 1];
    if (!n || n.d === BEATS[i].d) return;
    const ad = A[n.d];
    try {
      if (n.d === 'b') { if (!ad.same(ad.at(), n)) ad.go(n); return; }
      resume(n.d);
      if (!ad.same(ad.at(), n)) ad.go(n);
      pauseT[n.d] = setTimeout(() => { if (shown !== n.d) pause(n.d); }, 4000);   // long enough for its scene to load
    } catch (e) { console.warn('prefetch', i + 1, e); }
  }

  function goBeat(i, dir = 0) {
    i = Math.max(0, Math.min(BEATS.length - 1, i));
    const b = BEATS[i], ad = A[b.d];
    try {
      if (shown === b.d) {
        const c = ad.at();
        if (dir > 0 && ad.isNext(c, b)) ad.next();
        else if (dir < 0 && ad.isPrev(c, b)) ad.prev();
        else if (!ad.same(c, b)) ad.go(b);
      } else {
        resume(b.d);
        if (ad.same(ad.at(), b)) ad.replay(b); else ad.go(b);
        show(b.d, dir < 0 ? -1 : 1);
      }
    } catch (e) { console.warn('beat', i, e); }
    cur = i;
    bar.style.width = ((i + 1) / BEATS.length * 100).toFixed(2) + '%';
    history.replaceState(null, '', '#' + (i + 1));
    markMenu();
    setTimeout(() => { if (cur === i) prefetch(i); }, 1300);   // after this beat's own transition has played
  }
  const next = () => ready && cur < BEATS.length - 1 && goBeat(cur + 1, 1);
  const prev = () => ready && cur > 0 && goBeat(cur - 1, -1);

  // ---- headings menu: one entry per chapter, in order
  const chapters = []; BEATS.forEach((b, i) => { if (!chapters.length || chapters.at(-1).ch !== b.ch) chapters.push({ ch: b.ch, i }); });
  const menu = document.getElementById('menu'), mbtn = document.getElementById('menu-btn');
  menu.querySelector('ol').innerHTML = chapters.map((c, k) => `<li><button type="button" data-i="${c.i}"><i>${String(k + 1).padStart(2, '0')}</i>${c.ch}</button></li>`).join('');
  const openMenu = o => { menu.hidden = !o; mbtn.classList.toggle('open', o); mbtn.setAttribute('aria-expanded', o); };
  function markMenu() { const ch = BEATS[cur].ch; menu.querySelectorAll('button').forEach(b => b.classList.toggle('cur', BEATS[+b.dataset.i].ch === ch)); }
  mbtn.addEventListener('click', () => openMenu(menu.hidden));
  menu.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { openMenu(false); goBeat(+b.dataset.i); } });

  function key(k) {
    if (k === 'm' || k === 'M') return openMenu(menu.hidden);
    if (k === 'Escape') return openMenu(false);
    if (!menu.hidden) return;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) next();
    else if (['ArrowLeft', 'PageUp'].includes(k)) prev();
    else if (k === 'Home') goBeat(0);
    else if (k === 'End') goBeat(BEATS.length - 1);
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  }
  document.addEventListener('keydown', e => { if (e.target.closest?.('#menu')) return; if (['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', ' ', 'Enter', 'Home', 'End'].includes(e.key)) e.preventDefault(); key(e.key); });
  window.addEventListener('message', e => {
    const m = e.data; if (!m || !m.wgm) return;
    if (m.wgm === 'key') key(m.key);
    else if (m.wgm === 'click') { if (!menu.hidden) openMenu(false); else next(); }
  });

  // ---- load the three parts, each at its first beat, then start
  const start = Math.max(0, Math.min(BEATS.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  ['a', 'j', 'b'].forEach(d => { F[d].src = A[d].url(first(d)); });
  const fill = document.querySelector('#loading b');
  const t0 = performance.now();
  (function wait() {
    let ok = 0; ['a', 'j', 'b'].forEach(d => { try { if (A[d].ready()) ok++; } catch (_) {} });
    fill.style.width = (ok / 3 * 100) + '%';
    if (ok < 3 && performance.now() - t0 < 30000) return setTimeout(wait, 150);
    // give WeGuide World a moment to build the town before anything is paused
    setTimeout(() => {
      ready = true;
      const d0 = BEATS[start].d;
      ['a', 'j', 'b'].forEach(d => { if (d !== d0) try { W(d).__wgPause && W(d).__wgPause(); } catch (_) {} });
      goBeat(start);
      document.getElementById('loading').classList.add('done');
    }, 1800);
  })();
  window.__master = { BEATS, goBeat, get cur() { return cur; }, get shown() { return shown; } };
})();
