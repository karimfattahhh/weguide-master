// 03 · The destination: motion with GSAP (vendor/gsap). tower.js renders the Tower and lights its tiers;
// deck.js decides what is showing. This file adds how it arrives:
//  · click 0: the Tower rises on a column of light, motes drift up through it, the headline rises letter by letter
//  · click 1: the report card lands; its ring fills and the number counts to 55; Done / Missing / Next step follow
//  · click 2: the top floor: the headline, the two keys, a warm flare at the top while her counselor holds ignition
// Forward by one click animates; any other move sets the end state at once.
(() => {
  const slide = document.querySelector('.s-dest');
  if (!slide || !window.gsap) return;
  gsap.registerPlugin(SplitText);
  const $ = (q) => slide.querySelector(q), $$ = (q) => [...slide.querySelectorAll(q)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lines = () => $$('.ds-say > .pr-line');
  let current = null, last = -1, motes = null, flare = null, motesOn = false;

  const rise = (h, at, tl) => h && h._split && tl.fromTo(h._split.chars, { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: { each: .02 } }, at);

  // motes of light drifting up the column, forever, while the slide shows
  function startMotes() {
    stopMotes();
    const box = $('.ds-motes');
    if (!box.children.length) box.innerHTML = '<i></i>'.repeat(22);
    motesOn = true; motes = gsap.timeline();
    [...box.children].forEach((m, i) => {
      const run = () => {
        if (!motesOn) return;
        const d = gsap.utils.random(3.5, 6);
        gsap.timeline({ onComplete: run })
          .set(m, { x: gsap.utils.random(1010, 1230), y: gsap.utils.random(820, 1000), opacity: 0, scale: gsap.utils.random(.5, 1.4) })
          .to(m, { y: `-=${gsap.utils.random(380, 700)}`, x: `+=${gsap.utils.random(-30, 30)}`, duration: d, ease: 'none' }, 0)
          .to(m, { opacity: .9, duration: d * .25 }, 0)
          .to(m, { opacity: 0, duration: d * .3 }, d * .7);
      };
      motes.add(gsap.delayedCall(i * .25, run), 0);
    });
  }
  function stopMotes() { motesOn = false; if (motes) { motes.kill(); motes = null; } gsap.killTweensOf($$('.ds-motes i')); gsap.set($$('.ds-motes i'), { opacity: 0 }); }
  function stopFlare() { if (flare) { flare.kill(); flare = null; } gsap.set($('.ds-flare'), { opacity: 0 }); }

  const steps = {
    0(tl) {
      tl.fromTo($('.ds-beam'), { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: .7, duration: 1.4, ease: 'expo.out' }, .1);
      tl.fromTo('#ds-canvas', { y: 240, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform,opacity' }, .25);
      rise(lines()[0].querySelector('.pr-h'), .5, tl);
      tl.fromTo(lines()[0].querySelectorAll('.pr-kick, .pr-sub'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .6, clearProps: 'opacity,transform' }, .35);
      tl.call(startMotes, null, .6);
    },
    1(tl) {
      const line = lines()[1], rep = line.querySelector('.ds-rep'), num = line.querySelector('.ds-pct b[data-to]'), o = { v: 0 };
      rise(line.querySelector('.pr-h'), .05, tl);
      tl.fromTo(rep, { opacity: 0, y: 60, rotateX: 18 }, { opacity: 1, y: 0, rotateX: 0, duration: 1, ease: 'expo.out', transformPerspective: 1200, transformOrigin: '50% 0%', clearProps: 'opacity,transform' }, .3);
      tl.fromTo(line.querySelector('.ds-ring-fg'), { strokeDashoffset: 326.7 }, { strokeDashoffset: 326.7 * .45, duration: 1.6, ease: 'power3.inOut', clearProps: 'strokeDashoffset' }, .7);
      tl.fromTo(o, { v: 0 }, { v: +num.dataset.to, duration: 1.6, ease: 'power3.inOut', onUpdate: () => { num.textContent = Math.round(o.v); } }, .7);
      tl.fromTo(line.querySelector('.ds-bar i'), { width: '0%' }, { width: '55%', duration: 1.6, ease: 'power3.inOut', clearProps: 'width' }, .7);
      tl.fromTo(line.querySelectorAll('.ds-rep dt, .ds-rep dd'), { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: .5, ease: 'power3.out', stagger: .1, clearProps: 'opacity,transform' }, 1.2);
    },
    2(tl) {
      const line = lines()[2];
      rise(line.querySelector('.pr-h'), .05, tl);
      tl.fromTo(line.querySelectorAll('.ds-keys li'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'back.out(2)', stagger: .2, clearProps: 'opacity,transform' }, .7);
      tl.fromTo($('.ds-key'), { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: .8, ease: 'expo.out', clearProps: 'opacity,transform' }, .9);
      tl.fromTo($('.ds-key-i'), { rotate: -90 }, { rotate: 0, duration: .9, ease: 'back.out(2)', transformOrigin: '30% 50%' }, 1.1);
      tl.call(() => { stopFlare(); flare = gsap.fromTo($('.ds-flare'), { opacity: .15, scale: .8 }, { opacity: .7, scale: 1.15, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }); }, null, .5);
    },
  };

  function play(at, animate) {
    if (current) current.progress(1).kill();
    if (at !== 2) stopFlare();
    const tl = gsap.timeline();
    steps[at] && steps[at](tl);
    if (!animate || reduce) tl.progress(1);
    if (!animate && !motes) startMotes();
    current = tl;
  }

  function sync() {
    const active = slide.classList.contains('is-active'), at = +slide.dataset.at || 0;
    if (!active) { if (last !== -1) { stopMotes(); stopFlare(); if (current) current.progress(1).kill(); current = null; } last = -1; return; }
    if (at === last) return;
    play(at, at === last + 1 || (last === -1 && at === 0));
    last = at;
  }

  document.fonts.ready.then(() => {
    lines().forEach(l => { const h = l.querySelector('.pr-h'); if (h) h._split = SplitText.create(h, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' }); });
    new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
    last = -1; sync();
  });
})();
