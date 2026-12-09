// 04 · WeGuide World, by purpose: motion with GSAP (vendor/gsap). world.js renders the real town and keeps the pins
// on their buildings; deck.js decides what is showing. This file adds how each click arrives:
//  · click 0: the headline rises letter by letter as the camera comes down; the four pins pop up one by one
//  · click 1: Nizar's sentence rises line by line, its key words marked; "advised freedom" follows
// Forward by one click animates; any other move sets the end state at once.
(() => {
  const slide = document.querySelector('.s-world');
  if (!slide || !window.gsap) return;
  gsap.registerPlugin(SplitText);
  const $ = (q, r = slide) => r.querySelector(q), $$ = (q, r = slide) => [...r.querySelectorAll(q)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lines = () => $$('.wd-panel > .pr-line');
  let current = null, last = -1;

  const fade = (els, at, tl, gap = .25) => tl.fromTo(els, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: gap, clearProps: 'opacity,transform' }, at);

  const steps = {
    0(tl) {
      const line = lines()[0], h = $('.pr-h', line);
      if (h._split) tl.fromTo(h._split.chars, { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: { each: .018 } }, .5);
      fade($$('.pr-kick, .pr-sub, .wd-more', line), .35, tl, .5);
      tl.fromTo($$('.wd-pin'), { scale: 0 }, { scale: 1, duration: .9, ease: 'elastic.out(1, .5)', stagger: .3, transformOrigin: '0 0', clearProps: 'transform' }, 1.4);
    },
    1(tl) {
      const line = lines()[1];
      fade($('.pr-kick', line), 0, tl);
      $$('.wd-rule > span').forEach((sp, i) => {
        tl.fromTo($$('.w', sp), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity' }, .2 + i * .5);
        tl.fromTo($$('em', sp), { '--mk': '0%' }, { '--mk': '100%', duration: .6, ease: 'power2.inOut' }, .8 + i * .5);
      });
      fade($('.wd-free', line), 1.9, tl);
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

  // the closing sentence, word by word (em kept whole so its mark stays one piece)
  function wrapRule() {
    $$('.wd-rule > span').forEach(sp => {
      [...sp.childNodes].forEach(node => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.append(part);
            else { const w = document.createElement('span'); w.className = 'w'; w.textContent = part; frag.append(w); }
          });
          node.replaceWith(frag);
        } else if (node.nodeName === 'EM') node.classList.add('w');
      });
    });
  }

  document.fonts.ready.then(() => {
    const h = $('.pr-h:not(.wd-rule)', lines()[0]);
    if (h) h._split = SplitText.create(h, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' });
    wrapRule();
    new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
    last = -1; sync();
  });
})();
