// 02 · The promise: motion with GSAP (vendor/gsap). promise.js mounts the live bot and wraps the promise into
// word spans (.w); deck.js decides what is showing. This file adds how it arrives:
//  · from the dark problem slide, the light opens out of the bot (a dark layer with a growing hole, .pm-dawn)
//  · the three lines draw themselves, then points of light travel along them into the bot, which pulses as each lands
//  · the logo wipes in and the promise rises word by word; its key phrases are marked after
//  · click 1: the promise lifts away, WeGuide World rises into place under the bot
// Forward by one click animates; any other move sets the end state at once.
(() => {
  const slide = document.querySelector('.s-promise');
  if (!slide || !window.gsap) return;
  gsap.registerPlugin(SplitText, DrawSVGPlugin, MotionPathPlugin);
  const $ = (q) => slide.querySelector(q), $$ = (q) => [...slide.querySelectorAll(q)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths = () => $$('.pm-flow path:not(.pm-flow-run)');
  let howSplit = null, loop = null, current = null, last = -1;

  function words(tl, at, fast) {
    const w = $$('.pm-promise .w'), em = $$('.pm-promise em');
    tl.fromTo(w, { opacity: 0, yPercent: 60, rotateX: -50 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: .7, ease: 'expo.out', stagger: fast ? .02 : .035, transformPerspective: 600, transformOrigin: '50% 100%', clearProps: 'transform' }, at);
    tl.fromTo(em, { '--mk': '0%' }, { '--mk': '100%', duration: .6, ease: 'power2.inOut', stagger: .25 }, fast ? at + .8 : at + 1.6);
  }

  // points of light along the three lines, one after another, forever; the bot pulses as each arrives
  function startLoop() {
    stopLoop();
    const ps = paths(), comets = $$('.pm-comet'), pulse = $('.pm-pulse'), halo = $('.pm-halo');
    loop = gsap.timeline({ repeat: -1, repeatDelay: .4 });
    comets.forEach((c, i) => {
      const t = i * .55;
      loop.fromTo(c, { opacity: 0 }, { opacity: 1, duration: .2 }, t)
        .to(c, { duration: 1.3, ease: 'power2.in', motionPath: { path: ps[i], align: ps[i], alignOrigin: [.5, .5] } }, t)
        .to(c, { opacity: 0, scale: .4, duration: .2 }, t + 1.15)
        .fromTo(pulse, { scale: .6, opacity: .9 }, { scale: 1.5, opacity: 0, duration: .9, ease: 'power2.out' }, t + 1.25)
        .fromTo(halo, { scale: 1.12 }, { scale: 1, duration: .8, ease: 'power2.out' }, t + 1.25);
    });
  }
  function stopLoop() { if (loop) { loop.kill(); loop = null; } gsap.set($$('.pm-comet'), { opacity: 0 }); }

  const steps = {
    0(tl, dawn) {
      const ps = paths(), bot = $('.pm-bot');
      if (dawn) {
        const d = $('.pm-dawn');
        tl.set(d, { display: 'block', '--r': '0px' }, 0)
          .to(d, { '--r': '2300px', duration: 1.8, ease: 'expo.inOut' }, .35)
          .set(d, { display: 'none' });
      }
      tl.fromTo(bot, { opacity: 0, scale: .5, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 1.3, ease: 'elastic.out(1, .6)', clearProps: 'transform,opacity' }, dawn ? .45 : .2);
      tl.fromTo(ps, { drawSVG: '0%' }, { drawSVG: '100%', duration: .9, ease: 'power2.inOut', stagger: .12 }, dawn ? 1.1 : .7);
      tl.fromTo($('.pm-copy .pr-kick'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', clearProps: 'transform,opacity' }, dawn ? 1.2 : .8);
      tl.fromTo($('.pm-logo'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .9, ease: 'expo.inOut' }, dawn ? 1.35 : .95);
      words(tl, dawn ? 1.7 : 1.3);
      tl.call(startLoop, null, dawn ? 2 : 1.6);
    },
    1(tl) {
      stopLoop();
      const w = $$('.pm-promise .w');
      tl.to(w, { opacity: 0, yPercent: -60, duration: .4, ease: 'power2.in', stagger: { each: .006, from: 'end' }, clearProps: 'opacity,transform' }, 0);
      tl.to($('.pm-bot'), { x: -10, y: -110, scale: .74, duration: 1.2, ease: 'expo.inOut' }, 0);
      tl.fromTo($('.pm-world'), { y: 180, scale: 1.2 }, { y: 0, scale: 1, duration: 1.6, ease: 'expo.out', transformOrigin: '50% 0%', clearProps: 'transform' }, .1);
      if (howSplit) tl.fromTo(howSplit.chars, { yPercent: 115 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: { each: .02, from: 'start' } }, .5);
      tl.fromTo($$('.pm-how .pr-kick, .pm-how .pr-sub'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .5, clearProps: 'opacity,transform' }, .35);
    },
  };

  function play(at, animate, dawn) {
    if (current) current.progress(1).kill();
    const tl = gsap.timeline();
    steps[at] && steps[at](tl, dawn && animate);
    if (!animate || reduce) { tl.progress(1); if (at === 0) startLoop(); }
    current = tl;
  }

  function sync() {
    const active = slide.classList.contains('is-active'), at = +slide.dataset.at || 0;
    if (!active) { if (last !== -1) { stopLoop(); if (current) current.progress(1).kill(); current = null; } last = -1; return; }
    if (at === last) return;
    const fromDark = last === -1 && !!document.querySelector('.s-problem.is-leaving');
    play(at, at === last + 1 || (last === -1 && at === 0), fromDark);
    last = at;
  }

  // a click on the bot (promise.js) replays the promise
  function watchReplay() {
    const line = $('.pm-promise');
    new MutationObserver(() => {
      if (!line.classList.contains('replay') || +slide.dataset.at) return;
      const tl = gsap.timeline(); words(tl, 0, true);
    }).observe(line, { attributes: true, attributeFilter: ['class'] });
  }

  document.fonts.ready.then(() => {
    const h = $('.pm-how .pr-h');
    if (h) howSplit = SplitText.create(h, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' });
    watchReplay();
    new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
    last = -1; sync();
  });
})();
