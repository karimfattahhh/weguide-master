// 05 · Maya's journey: motion with GSAP (vendor/gsap). journey.js moves the line and fills the record; journey3d.js
// renders the places; deck.js decides what is showing. This file adds how each click arrives:
//  · click 0: the headline rises letter by letter, her question pops up as a bubble, the six-step line draws itself
//  · click 1: the "before" pieces drop in from scattered angles and settle apart, never touching
//  · clicks 2–7: the headline rises, the place pill pops, the new piece slides onto her record and the counter bumps,
//    the step on the line pings and Maya's badge hops along to it; on click 2 the Universe's fields light up one by one
//  · click 8: back at the Tower, the summary rows and the three added pieces arrive in turn
// Forward by one click animates; any other move sets the end state at once.
(() => {
  const slide = document.querySelector('.s-journey');
  if (!slide || !window.gsap) return;
  gsap.registerPlugin(SplitText);
  const $ = (q, r = slide) => r.querySelector(q), $$ = (q, r = slide) => [...r.querySelectorAll(q)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lines = () => $$('.mj-panel > .pr-line');
  let current = null, last = -1;

  const fade = (els, at, tl, gap = .25, y = 20) => tl.fromTo(els, { opacity: 0, y }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: gap, clearProps: 'opacity,transform' }, at);
  const rise = (h, at, tl) => h && h._split && tl.fromTo(h._split.chars, { yPercent: 115 }, { yPercent: 0, duration: .9, ease: 'expo.out', stagger: { each: .02 } }, at);

  // one of the six steps (clicks 2–7)
  function stepIn(tl, at) {
    const line = lines()[at], li = $(`.mj-rec > ol > li[data-step="${at}"]`), node = $$('.mj-track li')[at - 2];
    fade($('.pr-kick', line), 0, tl, 0, 12);
    rise($('.pr-h', line), .1, tl);
    tl.fromTo($('.wd-place', line), { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(2.2)', transformOrigin: '0% 50%', clearProps: 'opacity,transform' }, .45);
    tl.fromTo($('.wd-place i', line), { scale: 0 }, { scale: 1, duration: .7, ease: 'elastic.out(1, .45)', clearProps: 'transform' }, .65);
    fade($('.pr-sub', line), .75, tl, 0);
    // her record: the new piece slides in, its detail unfolds after
    if (li) {
      tl.fromTo($('.mj-row', li), { opacity: 0, x: 36 }, { opacity: 1, x: 0, duration: .7, ease: 'expo.out', clearProps: 'opacity,transform' }, .5);
      tl.fromTo($(':scope > i', li), { scale: 0 }, { scale: 1, duration: .6, ease: 'back.out(3)', clearProps: 'transform' }, .55);
      tl.fromTo($('.mj-x > div', li).children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .12, clearProps: 'opacity,transform' }, .85);
      $$('.mj-chips span, .mj-steps li', li).length && tl.fromTo($$('.mj-chips span, .mj-steps li', li), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', stagger: .1, clearProps: 'opacity,transform' }, 1);
      $$('.mj-doc dd i', li).length && tl.fromTo($$('.mj-doc dd i', li), { scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power3.out', stagger: .12, transformOrigin: '0 50%', clearProps: 'transform' }, 1);
    }
    // the line: the step pings, Maya hops along to it (journey.js slides her across)
    if (node) tl.fromTo($('.mj-ping', node), { scale: .6, opacity: .9 }, { scale: 2.8, opacity: 0, duration: 1, ease: 'power2.out' }, .9);
    if (at > 2) tl.to($('.mj-me'), { keyframes: [{ y: -34, duration: .45, ease: 'power2.out' }, { y: 0, duration: .55, ease: 'bounce.out' }], clearProps: 'transform' }, 0);
  }

  const steps = {
    0(tl) {
      const line = lines()[0];
      fade($('.pr-kick', line), .2, tl, 0, 12);
      rise($('.pr-h', line), .35, tl);
      tl.fromTo($('.mj-bubble', line), { opacity: 0, scale: .82, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'back.out(1.8)', transformOrigin: '0% 100%', clearProps: 'opacity,transform' }, .9);
      fade($('.pr-sub', line), 1.5, tl, 0);
      tl.fromTo($('.mj-track'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut', transformOrigin: '0 50%', clearProps: 'transform' }, 1.2);
      tl.fromTo($$('.mj-track li'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, ease: 'back.out(2)', stagger: .12, clearProps: 'opacity,transform' }, 1.5);
    },
    1(tl) {
      const line = lines()[1];
      fade($('.pr-kick', line), 0, tl, 0, 12);
      rise($('.pr-h', line), .1, tl);
      // each piece drops in from its own angle and lands at its tilt (CSS), apart from the others
      $$('.mj-pieces li', line).forEach((li, i) => {
        tl.from(li, { opacity: 0, x: [-140, 160, -60][i], y: [-90, 60, 120][i], rotation: [-14, 12, -8][i], duration: .9, ease: 'expo.out', clearProps: 'opacity,transform' }, .45 + i * .22);
      });
      fade($('.mj-nofault', line), 1.5, tl, 0);
    },
    2(tl) {
      stepIn(tl, 2);
      // the Universe of Majors: its fields light up one by one, Business and law last, then her mark
      const fields = $$('.mj-uni-l'), hi = fields.filter(l => l.classList.contains('hi')), rest = fields.filter(l => !l.classList.contains('hi'));
      tl.fromTo(rest, { opacity: 0 }, { opacity: 1, duration: .5, ease: 'power1.out', stagger: { each: .08, from: 'random' }, clearProps: 'opacity' }, .7);
      tl.fromTo(hi, { opacity: 0 }, { opacity: 1, duration: .6, clearProps: 'opacity' }, 1.5);
      tl.fromTo($('.mj-uni-mk'), { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power3.out', clearProps: 'opacity' }, 1.9);
    },
    3: tl => stepIn(tl, 3), 4: tl => stepIn(tl, 4), 5: tl => stepIn(tl, 5), 6: tl => stepIn(tl, 6), 7: tl => stepIn(tl, 7),
    8(tl) {
      const line = lines()[8];
      fade($('.pr-kick', line), 0, tl, 0, 12);
      rise($('.pr-h', line), .1, tl);
      fade($$('.mj-sum > div', line), .6, tl, .35);
      tl.fromTo($$('.mj-added span', line), { opacity: 0, scale: .7, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(2.2)', stagger: .14, clearProps: 'opacity,transform' }, .85);
    },
  };

  function play(at, animate) {
    if (current) current.progress(1).kill();
    const tl = gsap.timeline();
    steps[at] && steps[at](tl);
    if (!animate || reduce) tl.progress(1);
    current = tl;
  }

  function sync() {
    const active = slide.classList.contains('is-active'), at = +slide.dataset.at || 0;
    if (!active) { if (current) current.progress(1).kill(); current = null; last = -1; return; }
    if (at === last) return;
    play(at, at === last + 1 || (last === -1 && at === 0));
    last = at;
  }

  // a ring on each step of the line, for the ping
  $$('.mj-track li').forEach(li => li.insertAdjacentHTML('beforeend', '<b class="mj-ping"></b>'));
  document.fonts.ready.then(() => {
    lines().forEach(l => { const h = $('.pr-h', l); if (h) h._split = SplitText.create(h, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' }); });
    new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
    last = -1; sync();
  });
})();
