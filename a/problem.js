// 01 · The problem: motion for each click, with GSAP (vendor/gsap). deck.js still decides what is showing
// ([data-step] / [data-until] → .on / .gone, and data-at on the slide); this file only adds how things arrive.
// Moving forward one click plays that click's timeline; any other move (back, a jump, arriving on the slide)
// sets the click's end state at once, so the deck can never be caught half-built.
(() => {
  const slide = document.querySelector('.s-problem');
  if (!slide || !window.gsap) return;
  gsap.registerPlugin(SplitText, ScrambleTextPlugin);
  const $ = (q) => slide.querySelector(q), $$ = (q) => [...slide.querySelectorAll(q)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deck = document.getElementById('deck');
  const stageXY = (el, fx = .5, fy = .5) => {   // an element's point in slide coordinates (1920 × 1080)
    const r = el.getBoundingClientRect(), d = deck.getBoundingClientRect(), k = d.width / 1920;
    return { x: (r.left - d.left + r.width * fx) / k, y: (r.top - d.top + r.height * fy) / k };
  };

  let splits = [];
  const heads = () => $$('.pr-line .pr-h, .pr-room .pr-h');
  const charsOf = (h) => h._split ? h._split.chars : [];
  function split() {
    splits.forEach(s => s.revert());
    splits = heads().map(h => (h._split = SplitText.create(h, { type: 'lines,words,chars', mask: 'lines', linesClass: 'split-line', charsClass: 'split-char', wordsClass: 'split-word' })));
  }

  // a headline rises out of its own lines, character by character, from the middle outward
  const rise = (h, at = 0, tl) => tl.fromTo(charsOf(h), { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: { each: .018, from: 'center' } }, at);
  const lineOf = (n) => $$('.pr-say > .pr-line')[n];

  const steps = {
    0(tl) {
      const line = lineOf(0), dots = $$('#pr-dots i'), cols = +getComputedStyle($('#pr-dots')).getPropertyValue('--cols') || 15;
      rise(line.querySelector('.pr-h'), .15, tl);
      tl.fromTo(line.querySelector('.pr-school'), { scrambleText: { text: ' ' } }, { duration: 1.2, scrambleText: { text: line.querySelector('.pr-school').textContent, chars: 'upperCase', speed: .6 } }, 0);
      const count = line.querySelector('.pr-count'), n = parseInt(count.textContent, 10) || 0, o = { v: 0 };
      tl.fromTo(o, { v: 0 }, { v: n, duration: 1.6, ease: 'power3.out', onUpdate: () => { count.textContent = Math.round(o.v); } }, .5);
      tl.fromTo(line.querySelector('.pr-sub'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', clearProps: 'opacity,transform' }, .6);
      tl.fromTo(dots, { scale: 0, opacity: 0 }, { scale: 1, opacity: (i, el) => el.classList.contains('me') ? 1 : .5, duration: .7, ease: 'back.out(2.2)',
        stagger: { grid: [Math.ceil(dots.length / cols), cols], from: 'center', amount: 1.4 } }, .3);
    },
    1(tl) {
      const dots = $$('#pr-dots i'), me = $('#pr-dots i.me'), file = $('.pr-file'), spark = $('.pr-spark');
      const a = stageXY(me), b = stageXY(file.querySelector('.pr-file-top'), .02, .5);
      // everyone else drifts away; the one student becomes a point of light that opens the file
      tl.to(dots.filter(d => d !== me), { x: () => gsap.utils.random(-260, 260), y: () => gsap.utils.random(-200, 200), opacity: 0, duration: .9, ease: 'power2.in', stagger: { amount: .3, from: 'random' } }, 0);
      tl.fromTo(spark, { x: a.x, y: a.y, opacity: 1, scale: 1 }, { x: b.x, y: b.y, duration: .9, ease: 'power3.inOut' }, .15);
      tl.to(spark, { scale: 3, opacity: 0, duration: .5, ease: 'power2.out' }, 1);
      tl.fromTo(file, { clipPath: 'circle(0px at 4% 6%)' }, { clipPath: 'circle(160% at 4% 6%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' }, .85);
      tl.fromTo(file.querySelectorAll('.pr-rows li'), { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: .6, ease: 'power3.out', stagger: .08, clearProps: 'opacity,transform' }, 1.25);
      rise(lineOf(1).querySelector('.pr-h'), .9, tl);
    },
    2(tl) {
      const major = $('.pr-major'), reel = $('.pr-reel'), items = [...reel.children], cursor = $('.pr-cursor');
      major.classList.remove('locked');
      const H = 72, to = (i) => -(i - 1) * H;   // item i sits in the lens
      const hit = (i) => () => items.forEach((s, j) => s.classList.toggle('hit', j === i));
      rise(lineOf(2).querySelector('.pr-h'), .1, tl);
      tl.set(reel, { y: to(0) }, 0).call(hit(0), null, 0);
      tl.fromTo(major, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', clearProps: 'opacity,transform' }, .3);
      // drifting, hesitating: Medicine … Business … Architecture … Engineering … Computer science … Engineering
      let t = 1.2;
      [2, 3, 1, 4, 1].forEach((i, n) => {
        tl.to(reel, { y: to(i), duration: n === 4 ? .9 : .7, ease: 'power3.inOut', onStart: () => items.forEach(s => s.classList.remove('hit')), onComplete: hit(i) }, t);
        t += n === 3 ? 1.1 : .95;
      });
      // one click locks it
      const rel = (dx, dy) => () => { const c = stageXY($('.pr-pick2'), .55, .5), m = stageXY(major, 0, 0); return [c.x - m.x + dx, c.y - m.y + dy]; };
      const p0 = rel(160, 120), p1 = rel(30, -8);
      tl.fromTo(cursor, { opacity: 0, left: () => p0()[0], top: () => p0()[1] }, { opacity: 1, left: () => p1()[0], top: () => p1()[1], duration: 1, ease: 'power3.out' }, t - .9);
      tl.to(cursor, { scale: .8, duration: .12, yoyo: true, repeat: 1, transformOrigin: '20% 10%' }, t + .15);
      tl.call(() => major.classList.add('locked'), null, t + .3);
      tl.fromTo($('.pr-select'), { scale: 1.06 }, { scale: 1, duration: .6, ease: 'back.out(3)' }, t + .3);
      tl.fromTo($('.pr-ok'), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .4 }, t + .5);
      tl.to(cursor, { opacity: 0, duration: .4 }, t + 1.1);
    },
    3(tl) {
      const h = lineOf(3).querySelector('.pr-h'), w = h._split.words, cut = w.findIndex(x => x.textContent.startsWith('But'));
      tl.fromTo(w.slice(0, cut).flatMap(x => [...x.querySelectorAll('.split-char')]), { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .02 }, .1);
      tl.fromTo(w.slice(cut).flatMap(x => [...x.querySelectorAll('.split-char')]), { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .03 }, 1.3);
    },
    field(tl, n) {
      const f = $$('.pr-field')[n - 4];
      tl.fromTo(f, { opacity: 0, y: -16, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(2)', clearProps: 'opacity,transform' }, .05);
      tl.fromTo(f.querySelector('.pr-empty'), { scrambleText: { text: ' ' } }, { duration: .9, scrambleText: { text: 'No record', chars: '▮▯', speed: .5 } }, .3);
    },
    7(tl) {
      rise($('.pr-room .pr-h'), .35, tl);
      tl.fromTo($$('.pr-room .pr-pick button'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'back.out(1.8)', stagger: .12, clearProps: 'opacity,transform' }, 1);
    },
    8(tl) {
      rise(lineOf(4).querySelector('.pr-h'), .1, tl);
      tl.fromTo($$('.pr-three li'), { opacity: 0, y: 60, rotateX: -35 }, { opacity: 1, y: 0, rotateX: 0, duration: .9, ease: 'expo.out', stagger: .14, transformPerspective: 900, clearProps: 'transform,opacity' }, .6);
    },
  };

  let current = null, last = -1;
  function play(at, animate) {
    if (current) current.progress(1).kill();
    // settle what earlier clicks leave behind
    if (at >= 3) $('.pr-major').classList.add('locked');
    if (at <= 1) $('.pr-major').classList.remove('locked');
    if (at === 0) gsap.set($$('#pr-dots i'), { x: 0, y: 0 });
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    const fn = at >= 4 && at <= 6 ? (t) => steps.field(t, at) : steps[at];
    if (fn) fn(tl);
    if (at >= 5 && at <= 6) for (let k = 4; k < at; k++) { const t2 = gsap.timeline(); steps.field(t2, k); t2.progress(1).kill(); }
    if (!animate || reduce) tl.progress(1);
    current = tl;
  }

  function sync() {
    const active = slide.classList.contains('is-active'), at = +slide.dataset.at || 0;
    if (!active) { last = -1; return; }
    if (at === last) return;
    play(at, at === last + 1 || (last === -1 && at === 0));
    last = at;
  }

  document.fonts.ready.then(() => {
    split();
    new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
    last = -1; sync();
  });
})();
