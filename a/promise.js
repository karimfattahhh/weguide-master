// 02 · The promise: the live WeGuide plush bot (intro-bot.js, bundled from ~/code/weguide-presentation/src/intro-bot.ts).
// It is mounted while the slide is showing and released after, so it never holds a WebGL context in the background.
// A click on the bot spins it and replays the promise; it does not move the deck on.
const slide = document.querySelector('.s-promise');
if (slide) {
  // the promise writes itself in, word by word (highlighted phrases stay together)
  const line = slide.querySelector('.pm-promise');
  let w = 0;
  const wrap = (text) => text.split(/(\s+)/).map(t => (t.trim() ? `<span class="w" style="--w:${w++}">${t}</span>` : t)).join('');
  line.innerHTML = [...line.childNodes].map(n => n.nodeType === 3 ? wrap(n.textContent)
    : `<em style="--w:${w}">${wrap(n.textContent)}</em>`).join('');

  const host = document.getElementById('pm-bot');
  let bot = null, loading = false, release = 0;
  async function sync() {
    const on = slide.classList.contains('is-active');
    if (on) {
      clearTimeout(release);
      if (!bot && !loading) {
        loading = true;
        const { mountIntro } = await import('./intro-bot.js');
        loading = false;
        if (slide.classList.contains('is-active') && !bot) bot = mountIntro(host);
      }
    } else if (bot) {
      release = setTimeout(() => { bot && bot.dispose(); bot = null; }, 700);
    }
  }
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class'] });
  // click 1 (WeGuide World opens below): the bot turns once, as if to look down at it
  let lastAt = slide.dataset.at;
  new MutationObserver(() => { const at = slide.dataset.at; if (at === '1' && lastAt !== '1' && bot) bot.spin(); lastAt = at; })
    .observe(slide, { attributes: true, attributeFilter: ['data-at'] });
  sync();

  slide.addEventListener('click', (e) => {
    if (!bot || !bot.over()) return;
    e.stopPropagation(); e.preventDefault();
    bot.spin();
    line.classList.remove('replay'); void line.offsetWidth; line.classList.add('replay');
  }, true);
}
